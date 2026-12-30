package com.example.demo.travel;

import com.alibaba.fastjson2.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

/** 成员通过本人登录接受邀请、提交约束和确认方案，不能由组织者代替。 */
@Service
@RequiredArgsConstructor
@Transactional
public class GroupTravelService {
    private final TravelCaseStore store;
    private final JdbcTemplate jdbc;
    public record Constraints(BigDecimal budgetLimit,String availableFrom,String availableUntil,Integer maxWalkMinutes,
                              List<String> requiredTags,List<String> preferredTags,List<String> avoidTags) {}
    public record Candidate(String id,String title,String startAt,String endAt,BigDecimal costPerPerson,
                            Integer maxContinuousWalkMinutes,List<String> tags,String source) {}
    public TravelCaseStore.Case create(String owner,String title){
        var item=store.create(owner,"GROUP",title,JSONObject.of("constraints",new JSONObject(),"candidates",new JSONArray(),
                "votes",new JSONObject(),"comparison",new JSONArray(),"agreement",null));
        jdbc.update("INSERT INTO travel_group_member(case_id,user_name,accepted) VALUES(?,?,true)",item.id(),owner);return item;
    }
    public void invite(String owner,String id,String username){
        var item=store.get(owner,id,"GROUP");TravelCaseStore.text(username,"被邀请账号",100);
        if(username.equals(owner))throw new IllegalArgumentException("组织者已加入");
        if(jdbc.queryForObject("SELECT COUNT(*) FROM travel_group_member WHERE case_id=?",Integer.class,id)>=20)throw new IllegalArgumentException("每组最多20个账号");
        if(jdbc.queryForObject("SELECT COUNT(*) FROM travel_group_member WHERE case_id=? AND user_name=?",Integer.class,id,username)>0)
            throw new IllegalArgumentException("该账号已有邀请或已加入");
        jdbc.update("INSERT INTO travel_group_member(case_id,user_name,accepted) VALUES(?,?,false)",item.id(),username);
    }
    public List<Map<String,String>> invitations(String owner){
        TravelPlanningService.requireOwner(owner);
        return jdbc.query("SELECT c.id,c.title,c.owner_name FROM travel_case c JOIN travel_group_member m ON c.id=m.case_id WHERE m.user_name=? AND m.accepted=false",
                (rs,row)->Map.of("id",rs.getString(1),"title",rs.getString(2),"organizer",rs.getString(3)),owner);
    }
    public TravelCaseStore.Case join(String owner,String id){
        TravelPlanningService.requireOwner(owner);
        if(jdbc.update("UPDATE travel_group_member SET accepted=true WHERE case_id=? AND user_name=? AND accepted=false",id,owner)!=1)
            throw new IllegalArgumentException("没有待接受的本人邀请");
        var item=store.internal(id);reset(item.data());return store.update(item,item.data());
    }
    public TravelCaseStore.Case get(String owner,String id){member(owner,id);return store.internal(id);}
    public List<TravelCaseStore.Case> list(String owner){
        TravelPlanningService.requireOwner(owner);
        return jdbc.query("SELECT case_id FROM travel_group_member WHERE user_name=? AND accepted=true",
                (rs,row)->store.internal(rs.getString(1)),owner);
    }
    public TravelCaseStore.Case setConstraints(String owner,String id,Constraints value){
        var item=get(owner,id);
        if(value==null||value.budgetLimit()==null||value.budgetLimit().signum()<0||value.budgetLimit().compareTo(new BigDecimal("100000000"))>0
                ||value.maxWalkMinutes()==null||value.maxWalkMinutes()<0||value.maxWalkMinutes()>1440)
            throw new IllegalArgumentException("须确认本人预算上限和连续步行上限");
        var from=TravelCaseStore.time(value.availableFrom(),"日期时间");var until=TravelCaseStore.time(value.availableUntil(),"日期时间");
        if(!until.isAfter(from))throw new IllegalArgumentException("本人可用结束时间须晚于开始时间");
        tags(value.requiredTags());tags(value.preferredTags());tags(value.avoidTags());
        item.data().getJSONObject("constraints").put(owner,JSON.toJSON(value));reset(item.data());
        return store.update(item,item.data());
    }
    public JSONObject compare(String owner,String id,List<Candidate> candidates){
        var item=store.get(owner,id,"GROUP");member(owner,id);
        if(candidates==null||candidates.isEmpty()||candidates.size()>10)throw new IllegalArgumentException("须提供1—10个候选");
        Set<String> ids=new HashSet<>();
        for(Candidate candidate:candidates){
            if(candidate==null)throw new IllegalArgumentException("候选为空");
            TravelCaseStore.text(candidate.id(),"候选编号",80);TravelCaseStore.text(candidate.title(),"候选标题",200);
            TravelCaseStore.link(candidate.source());
            if(!ids.add(candidate.id())||candidate.costPerPerson()==null||candidate.costPerPerson().signum()<0
                    ||candidate.maxContinuousWalkMinutes()==null||candidate.maxContinuousWalkMinutes()<0
                    ||!TravelCaseStore.time(candidate.endAt(),"日期时间").isAfter(TravelCaseStore.time(candidate.startAt(),"日期时间")))
                throw new IllegalArgumentException("候选编号、费用、步行或时间无效");
            tags(candidate.tags());
        }
        item.data().put("candidates",JSON.toJSON(candidates));reset(item.data());
        JSONObject result=evaluate(item);
        item.data().put("comparison",result.getJSONArray("candidates"));store.update(item,item.data());return result;
    }
    public TravelCaseStore.Case confirm(String owner,String id,String candidateId){
        TravelCaseStore.text(candidateId,"候选编号",80);var item=get(owner,id);JSONObject evaluated=evaluate(item);
        JSONObject candidate=evaluated.getJSONArray("candidates").stream().map(JSONObject.class::cast)
                .filter(row->candidateId.equals(row.getString("id"))).findFirst().orElseThrow(()->new IllegalArgumentException("候选不存在"));
        if(!candidate.getJSONArray("violations").isEmpty()||!evaluated.getJSONArray("missingMembers").isEmpty())
            throw new IllegalArgumentException("候选有硬约束冲突或成员尚未提交约束，不能确认");
        item.data().getJSONObject("votes").put(owner,candidateId);
        List<String> members=members(id);
        boolean agreed=members.stream().allMatch(user->candidateId.equals(item.data().getJSONObject("votes").getString(user)));
        item.data().put("agreement",agreed?candidateId:null);return store.update(item,item.data());
    }
    public List<Map<String,Object>> memberStatus(String owner,String id){
        member(owner,id);return jdbc.query("SELECT user_name,accepted FROM travel_group_member WHERE case_id=? ORDER BY user_name",
                (rs,row)->Map.<String,Object>of("userName",rs.getString(1),"accepted",rs.getBoolean(2)),id);
    }
    public void leave(String owner,String id){
        TravelPlanningService.requireOwner(owner);var item=store.internal(id);
        if(item.owner().equals(owner))throw new IllegalArgumentException("组织者不能退出自己的组");
        if(jdbc.update("DELETE FROM travel_group_member WHERE case_id=? AND user_name=?",id,owner)!=1)throw new IllegalArgumentException("没有该邀请或成员记录");
        item.data().getJSONObject("constraints").remove(owner);reset(item.data());store.update(item,item.data());
    }
    private JSONObject evaluate(TravelCaseStore.Case item){
        List<String> missing=new ArrayList<>();var constraints=item.data().getJSONObject("constraints");
        List<String> members=members(item.id());for(String member:members)if(!constraints.containsKey(member))missing.add(member);
        List<JSONObject> results=new ArrayList<>();
        for(Object raw:item.data().getJSONArray("candidates")){
            Candidate candidate=((JSONObject)JSON.toJSON(raw)).to(Candidate.class);
            List<String> violations=new ArrayList<>();int total=0,worst=0;JSONObject satisfaction=new JSONObject();
            for(String member:members){
                if(!constraints.containsKey(member))continue;
                Constraints c=constraints.getJSONObject(member).to(Constraints.class);
                if(candidate.costPerPerson().compareTo(c.budgetLimit())>0)violations.add(member+"：人均费用超预算");
                if(TravelCaseStore.time(candidate.startAt(),"日期时间").isBefore(LocalDateTime.parse(c.availableFrom()))
                        ||TravelCaseStore.time(candidate.endAt(),"日期时间").isAfter(LocalDateTime.parse(c.availableUntil())))violations.add(member+"：时间不在本人可用窗口");
                if(candidate.maxContinuousWalkMinutes()>c.maxWalkMinutes())violations.add(member+"：连续步行超限");
                if(!candidate.tags().containsAll(c.requiredTags()))violations.add(member+"：缺少必须项目");
                if(c.avoidTags().stream().anyMatch(candidate.tags()::contains))violations.add(member+"：包含明确排除项目");
                int missed=(int)c.preferredTags().stream().filter(tag->!candidate.tags().contains(tag)).count();
                total+=missed;worst=Math.max(worst,missed);satisfaction.put(member,missed);
            }
            results.add(JSONObject.of("id",candidate.id(),"title",candidate.title(),"violations",violations,
                    "worstMissedPreferences",worst,"totalMissedPreferences",total,"memberMissedPreferences",satisfaction,"costPerPerson",candidate.costPerPerson(),"source",candidate.source()));
        }
        var recommended=results.stream().filter(row->row.getJSONArray("violations").isEmpty()&&missing.isEmpty())
                .min(Comparator.comparingInt((JSONObject row)->row.getIntValue("worstMissedPreferences"))
                        .thenComparingInt(row->row.getIntValue("totalMissedPreferences")).thenComparing(row->row.getBigDecimal("costPerPerson")));
        return JSONObject.of("candidates",results,"missingMembers",missing,"recommendedId",recommended.map(row->row.getString("id")).orElse(null),
                "notice","只比较给定候选及成员自报条件，先满足所有硬约束，再最小化最不满意成员的未满足偏好数、总未满足数及人均费用。标签精确匹配，不代表语义或事实已核实。推荐不等于全员同意。");
    }
    private void member(String owner,String id){
        TravelPlanningService.requireOwner(owner);
        if(jdbc.queryForObject("SELECT COUNT(*) FROM travel_group_member WHERE case_id=? AND user_name=? AND accepted=true",
                Integer.class,id,owner)!=1)throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"未加入该协商组或无权访问");
    }
    private List<String> members(String id){return jdbc.query("SELECT user_name FROM travel_group_member WHERE case_id=? AND accepted=true ORDER BY user_name",(rs,row)->rs.getString(1),id);}
    private static void tags(List<String> values){
        if(values==null||values.size()>20||values.stream().anyMatch(value->value==null||value.isBlank()||value.length()>80))
            throw new IllegalArgumentException("标签须为最多20项字符串，没偏好请明确传空数组");
    }
    private static void reset(JSONObject data){data.put("votes",new JSONObject());data.put("agreement",null);data.put("comparison",new JSONArray());}
}
