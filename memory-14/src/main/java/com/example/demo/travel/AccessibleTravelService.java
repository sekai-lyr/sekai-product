package com.example.demo.travel;

import com.alibaba.fastjson2.*;
import com.example.demo.service.AmapService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

/** 通行结论必须绑定当前路线指纹和未过期的本人核对证据；模拟与真实数据分开。 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AccessibleTravelService {
    private final TravelCaseStore store;
    private final TravelEvidenceFileService files;
    private final AmapService amap;
    public record Needs(Boolean avoidStairs,Boolean needsElevator,Integer maxContinuousWalkMinutes,Integer restEveryMinutes,
                        Double minDoorWidthCm,Double maxSlopePercent,Boolean needsAccessibleToilet) {}
    public record Evidence(String city,String from,String to,String mode,String routeFingerprint,Boolean stepFree,
                           Boolean elevatorAvailable,Boolean accessibleToilet,Boolean restSeat,Double doorWidthCm,Double slopePercent,
                           String observedAt,String expiresAt,String source,List<String> photoIds,Boolean simulated) {}
    public record Stop(String stopId,String address,String startAt,Integer durationMinutes,String modeFromPrevious,
                       List<String> evidenceIds,Boolean restStop,Boolean locked,BigDecimal additionalCost,Integer activityWalkMinutes) {
        public Stop(String stopId,String address,String startAt,Integer durationMinutes,String modeFromPrevious,
                    List<String> evidenceIds,Boolean restStop,Boolean locked,BigDecimal additionalCost){
            this(stopId,address,startAt,durationMinutes,modeFromPrevious,evidenceIds,restStop,locked,additionalCost,null);
        }
    }
    public record Barrier(List<String> evidenceIds,String description,String observedAt,List<String> photoIds,Boolean simulated) {}

    public TravelCaseStore.Case saveNeeds(String owner,String title,Needs needs){
        if(needs==null)throw new IllegalArgumentException("请先确认通行需求");
        if(needs.maxContinuousWalkMinutes()!=null&&(needs.maxContinuousWalkMinutes()<1||needs.maxContinuousWalkMinutes()>240)
                ||needs.restEveryMinutes()!=null&&(needs.restEveryMinutes()<1||needs.restEveryMinutes()>240)
                ||needs.minDoorWidthCm()!=null&&(!Double.isFinite(needs.minDoorWidthCm())||needs.minDoorWidthCm()<1||needs.minDoorWidthCm()>500)
                ||needs.maxSlopePercent()!=null&&(!Double.isFinite(needs.maxSlopePercent())||needs.maxSlopePercent()<0||needs.maxSlopePercent()>100))
            throw new IllegalArgumentException("通行需求数值无效");
        JSONObject data=(JSONObject)JSON.toJSON(needs);
        if(java.util.Arrays.stream(new Object[]{needs.avoidStairs(),needs.needsElevator(),needs.maxContinuousWalkMinutes(),needs.restEveryMinutes(),needs.minDoorWidthCm(),needs.maxSlopePercent(),needs.needsAccessibleToilet()}).allMatch(Objects::isNull))throw new IllegalArgumentException("至少明确一项功能需求，不推测诊断");
        return store.create(owner,"ACCESS_NEED",title,data);
    }
    public TravelCaseStore.Case submitEvidence(String owner,String title,Evidence value){
        if(value==null)throw new IllegalArgumentException("证据为空");
        TravelCaseStore.text(value.city(),"城市",100);TravelCaseStore.text(value.from(),"起点/地点",300);
        TravelCaseStore.text(value.to(),"终点/地点",300);TravelCaseStore.link(value.source());
        var observed=TravelCaseStore.time(value.observedAt(),"日期时间");var expiry=TravelCaseStore.time(value.expiresAt(),"日期时间");
        if(observed.isAfter(TravelCaseStore.now())||!expiry.isAfter(observed))throw new IllegalArgumentException("观察时间不能在未来，有效期必须晚于观察时间");
        if(value.simulated()==null)throw new IllegalArgumentException("须声明是否模拟数据");
        if(!value.from().equals(value.to())&&(value.mode()==null||!Set.of("walking","transit","driving").contains(value.mode())))
            throw new IllegalArgumentException("路段证据须声明交通方式");
        if(value.doorWidthCm()!=null&&(!Double.isFinite(value.doorWidthCm())||value.doorWidthCm()<0)
                ||value.slopePercent()!=null&&(!Double.isFinite(value.slopePercent())||value.slopePercent()<0))
            throw new IllegalArgumentException("门宽或坡度测量无效");
        photos(owner,value.photoIds());
        JSONObject data=(JSONObject)JSON.toJSON(value);data.put("review","PENDING");data.put("reviewNote","");
        return store.create(owner,"ACCESS_EVIDENCE",title,data);
    }
    /** 仅人工页面/接口调用，模型没有审核工具。 */
    public TravelCaseStore.Case review(String owner,String id,boolean approved,String note){
        var item=store.get(owner,id,null);
        if(!Set.of("ACCESS_EVIDENCE","BARRIER").contains(item.kind()))throw new IllegalArgumentException("不是待核验的证据/障碍");
        TravelCaseStore.text(note,"人工核对说明",1000);
        var data=item.data();data.put("review",approved?"OWNER_CONFIRMED":"REJECTED");
        data.put("reviewNote",note);data.put("reviewedAt",TravelCaseStore.now().toString());
        return store.update(item,data);
    }
    public TravelCaseStore.Case reportBarrier(String owner,Barrier value){
        if(value==null||value.evidenceIds()==null||value.evidenceIds().isEmpty()||value.evidenceIds().size()>10||value.simulated()==null)
            throw new IllegalArgumentException("须指定1—10项受影响证据和是否模拟");
        TravelCaseStore.text(value.description(),"障碍描述",1000);if(TravelCaseStore.time(value.observedAt(),"日期时间").isAfter(TravelCaseStore.now()))throw new IllegalArgumentException("障碍观察时间不能在未来");
        for(String id:value.evidenceIds()){
            var evidence=store.get(owner,id,"ACCESS_EVIDENCE");
            if(evidence.data().getBooleanValue("simulated")!=value.simulated())throw new IllegalArgumentException("模拟障碍不能作用于真实证据，反之亦然");
        }
        photos(owner,value.photoIds());var data=(JSONObject)JSON.toJSON(value);data.put("review","PENDING");data.put("resolved",false);
        return store.create(owner,"BARRIER","障碍报告",data);
    }
    public TravelCaseStore.Case resolveBarrier(String owner,String id,String note){
        var item=store.get(owner,id,"BARRIER");TravelCaseStore.text(note,"解除说明",1000);
        item.data().put("resolved",true);item.data().put("resolution",note);
        return store.update(item,item.data());
    }
    public List<TravelCaseStore.Case> lookup(String owner,String city,String query){
        TravelCaseStore.text(city,"城市",100);TravelCaseStore.text(query,"查询地点",300);
        return store.list(owner,"ACCESS_EVIDENCE").stream().filter(item->city.equals(item.data().getString("city"))
                &&(item.data().getString("from").contains(query)||item.data().getString("to").contains(query))).toList();
    }

    public JSONObject check(String owner,String needsId,String city,List<Stop> stops,boolean simulated){
        return check(owner,needsId,city,stops,simulated,new HashMap<>());
    }
    private JSONObject check(String owner,String needsId,String city,List<Stop> stops,boolean simulated,Map<String,JSONObject> routes){
        Needs needs=store.get(owner,needsId,"ACCESS_NEED").data().to(Needs.class);
        TravelCaseStore.text(city,"城市",100);
        if(stops==null||stops.isEmpty()||stops.size()>8)throw new IllegalArgumentException("一次检查1—8站");
        for(Stop stop:stops){
            if(stop==null)throw new IllegalArgumentException("时间点为空");
            TravelCaseStore.text(stop.stopId(),"时间点编号",80);TravelCaseStore.text(stop.address(),"地址",300);
            if(stop.durationMinutes()==null||stop.durationMinutes()<1||stop.durationMinutes()>1440)throw new IllegalArgumentException("停留时长无效");
            TravelCaseStore.time(stop.startAt(),"日期时间");
            if(stop.activityWalkMinutes()!=null&&(stop.activityWalkMinutes()<0||stop.activityWalkMinutes()>stop.durationMinutes()))
                throw new IllegalArgumentException("活动内步行分钟须在0至停留时长之间");
            if(stop.modeFromPrevious()!=null&&!Set.of("walking","transit","driving").contains(stop.modeFromPrevious()))throw new IllegalArgumentException("交通方式无效");
        }
        if(stops.stream().map(Stop::stopId).distinct().count()!=stops.size())throw new IllegalArgumentException("时间点编号重复");
        List<String> issues=new ArrayList<>(),unknown=new ArrayList<>();List<JSONObject> checks=new ArrayList<>();
        int walking=0;
        for(int i=0;i<stops.size();i++){
            if(Thread.currentThread().isInterrupted())throw new java.util.concurrent.CancellationException("检查已取消");
            Stop stop=stops.get(i);JSONObject row=JSONObject.of("stopId",stop.stopId(),"address",stop.address(),"startAt",stop.startAt(),"durationMinutes",stop.durationMinutes(),"evidence",new JSONArray());
            var selected=new ArrayList<TravelCaseStore.Case>();
            if(stop.evidenceIds()!=null)for(String id:stop.evidenceIds())selected.add(store.get(owner,id,"ACCESS_EVIDENCE"));
            var place=selected.stream().filter(e->city.equals(e.data().getString("city"))&&stop.address().equals(e.data().getString("from"))
                    &&stop.address().equals(e.data().getString("to"))).filter(e->trusted(owner,e,simulated,unknown,LocalDateTime.parse(stop.startAt()))).findFirst().orElse(null);
            if(place==null)unknown.add(stop.stopId()+"：缺少适用于该入口的有效人工核对证据");
            else{validate(needs,place.data(),false,stop.stopId(),issues,unknown);row.getJSONArray("evidence").add(proof(place));}
            if(i>0){
                Stop previous=stops.get(i-1);
                long gap=Duration.between(LocalDateTime.parse(previous.startAt()).plusMinutes(previous.durationMinutes()),TravelCaseStore.time(stop.startAt(),"日期时间")).toSeconds();
                if(gap<0)issues.add(stop.stopId()+"：与上一活动重叠");
                if(stop.modeFromPrevious()==null)unknown.add(stop.stopId()+"：交通方式未确认");
                else try{
                    String key=city+"|"+previous.address()+"|"+stop.address()+"|"+stop.modeFromPrevious();
                    JSONObject route=routes.get(key);
                    if(route==null){route=amap.route(previous.address(),stop.address(),city,stop.modeFromPrevious());routes.put(key,route);}
                    row.put("route",route);JSONObject path=route.getJSONArray("alternatives").getJSONObject(0);
                    int seconds=Integer.parseInt(path.getString("durationSeconds"));
                    if(seconds>gap)issues.add(stop.stopId()+"：交通衔接赶不上");
                    String fingerprint=path.getString("routeFingerprint");
                    var leg=selected.stream().filter(e->city.equals(e.data().getString("city"))&&previous.address().equals(e.data().getString("from"))
                            &&stop.address().equals(e.data().getString("to"))&&stop.modeFromPrevious().equals(e.data().getString("mode"))
                            &&fingerprint!=null&&fingerprint.equals(e.data().getString("routeFingerprint")))
                            .filter(e->trusted(owner,e,simulated,unknown,LocalDateTime.parse(stop.startAt()))).findFirst().orElse(null);
                    if(leg==null)unknown.add(stop.stopId()+"：缺少绑定当前地图路线指纹的通行证据，普通导航不能证明全程无台阶");
                    else{validate(needs,leg.data(),true,stop.stopId(),issues,unknown);row.getJSONArray("evidence").add(proof(leg));}
                    if(stop.modeFromPrevious().equals("walking")){
                        int minutes=(seconds+59)/60;walking+=minutes;row.put("walkingMinutes",minutes);
                        if(needs.maxContinuousWalkMinutes()!=null&&walking>needs.maxContinuousWalkMinutes())issues.add(stop.stopId()+"：两次已确认休息之间的步行超过个人上限");
                        if(needs.restEveryMinutes()!=null&&walking>needs.restEveryMinutes())issues.add(stop.stopId()+"：累计步行超过休息间隔");
                    }else if(needs.maxContinuousWalkMinutes()!=null||needs.restEveryMinutes()!=null)unknown.add(stop.stopId()+"：公交/驾车结果未覆盖全部接驳步行，仍需核实");
                }catch(java.util.concurrent.CancellationException error){throw error;
                }catch(Exception error){log.warn("通行路线查询失败：stop={} type={}",stop.stopId(),error.getClass().getSimpleName());unknown.add(stop.stopId()+"：地图路线未核实");}
            }
            if(needs.maxContinuousWalkMinutes()!=null||needs.restEveryMinutes()!=null){
                if(stop.activityWalkMinutes()==null)unknown.add(stop.stopId()+"：活动内步行时长未确认，不能只凭交通段判断体力");
                else{
                    walking+=stop.activityWalkMinutes();
                    if(needs.maxContinuousWalkMinutes()!=null&&walking>needs.maxContinuousWalkMinutes())issues.add(stop.stopId()+"：包含活动内步行后超过个人上限");
                    if(needs.restEveryMinutes()!=null&&walking>needs.restEveryMinutes())issues.add(stop.stopId()+"：活动内累计步行超过休息间隔");
                }
            }
            if(Boolean.TRUE.equals(stop.restStop())){
                if(place!=null&&Boolean.TRUE.equals(place.data().getBoolean("restSeat"))&&stop.durationMinutes()>=5)walking=0;
                else unknown.add(stop.stopId()+"：休息点座椅或至少5分钟休息尚未确认");
            }
            checks.add(row);
        }
        return JSONObject.of("status",(simulated?"SIMULATION_":"")+(issues.isEmpty()?(unknown.isEmpty()?"NO_CONFLICT_FOUND":"INCOMPLETE"):"CONFLICTS_FOUND"),
                "issues",issues,"unknown",unknown,"checks",checks,"simulated",simulated,"notice",
                "仅依据指定范围的本人核对证据与查询时路线；不能保证现场持续可通行，不作医疗判断。审核标签不代表政府或专家认证；模拟结果不能用于真实出行。");
    }
    public JSONObject replan(String owner,String needsId,String city,List<String> eventIds,List<Stop> original,List<List<Stop>> candidates,
                             BigDecimal extraBudget,boolean simulated){
        if(eventIds==null||eventIds.isEmpty()||candidates==null||candidates.isEmpty()||candidates.size()>3||extraBudget==null||extraBudget.signum()<0)
            throw new IllegalArgumentException("须指定障碍事件、1—3份候选和额外预算上限");
        Set<String> affectedEvidence=new HashSet<>();
        for(String id:eventIds){var event=store.get(owner,id,"BARRIER").data();
            if(event.getBooleanValue("simulated")!=simulated||event.getBooleanValue("resolved")||"REJECTED".equals(event.getString("review")))
                throw new IllegalArgumentException("事件已解除、不可信或与当前模拟模式不同");
            event.getJSONArray("evidenceIds").forEach(value->affectedEvidence.add(value.toString()));
        }
        check(owner,needsId,city,original,simulated,new HashMap<>()); // 验证原行程，保留其参数和锁定事项。
        Set<String> affectedStops=new HashSet<>();
        for(int i=0;i<original.size();i++){
            Stop stop=original.get(i);
            if(stop.evidenceIds()!=null)for(String evidenceId:stop.evidenceIds())if(affectedEvidence.contains(evidenceId)){
                affectedStops.add(stop.stopId());var evidence=store.get(owner,evidenceId,"ACCESS_EVIDENCE").data();
                if(i>0&&!evidence.getString("from").equals(evidence.getString("to")))affectedStops.add(original.get(i-1).stopId());
            }
        }
        if(affectedStops.isEmpty())throw new IllegalArgumentException("所选事件没有关联原行程证据，不能据此改写无关行程");
        List<JSONObject> results=new ArrayList<>();Map<String,JSONObject> cache=new HashMap<>();
        for(int i=0;i<candidates.size();i++){
            List<Stop> plan=candidates.get(i);List<String> rejected=new ArrayList<>();
            if(plan==null)throw new IllegalArgumentException("候选为空");
            for(Stop old:original)if(Boolean.TRUE.equals(old.locked())&&plan.stream().noneMatch(next->old.stopId().equals(next.stopId())
                    &&old.address().equals(next.address())&&LocalDateTime.parse(old.startAt()).equals(LocalDateTime.parse(next.startAt()))&&old.durationMinutes().equals(next.durationMinutes())))
                rejected.add("改变或删除已锁定事项："+old.stopId());
            for(Stop old:original)if(!affectedStops.contains(old.stopId())&&plan.stream().noneMatch(next->old.stopId().equals(next.stopId())
                    &&old.address().equals(next.address())&&LocalDateTime.parse(old.startAt()).equals(LocalDateTime.parse(next.startAt()))
                    &&old.durationMinutes().equals(next.durationMinutes())&&Objects.equals(old.modeFromPrevious(),next.modeFromPrevious())))
                rejected.add("改变或删除未受事件影响的事项："+old.stopId());
            BigDecimal cost=BigDecimal.ZERO;
            for(Stop next:plan){if(next.additionalCost()==null||next.additionalCost().signum()<0)throw new IllegalArgumentException("候选须明确每站额外费用，未知时先补齐");cost=cost.add(next.additionalCost());}
            if(cost.compareTo(extraBudget)>0)rejected.add("超过额外预算");
            JSONObject result=check(owner,needsId,city,plan,simulated,cache);
            long changed=original.stream().filter(old->plan.stream().noneMatch(next->old.stopId().equals(next.stopId())&&old.address().equals(next.address())
                    &&LocalDateTime.parse(old.startAt()).equals(LocalDateTime.parse(next.startAt()))&&Objects.equals(old.durationMinutes(),next.durationMinutes())&&Objects.equals(old.modeFromPrevious(),next.modeFromPrevious()))).count()
                    +plan.stream().filter(next->original.stream().noneMatch(old->old.stopId().equals(next.stopId()))).count();
            result.put("candidateIndex",i);result.put("changedStops",changed);result.put("additionalCost",cost);result.put("rejected",rejected);results.add(result);
        }
        var recommended=results.stream().filter(row->row.getJSONArray("rejected").isEmpty()&&row.getString("status").endsWith("NO_CONFLICT_FOUND"))
                .min(Comparator.comparingLong((JSONObject row)->row.getLongValue("changedStops")).thenComparing(row->row.getBigDecimal("additionalCost")));
        return JSONObject.of("events",eventIds,"candidates",results,"recommendedIndex",recommended.map(row->row.getInteger("candidateIndex")).orElse(null),
                "notice","仅比较提供的候选：先满足锁定事项和硬约束，再最少改动、最低额外费用；待核实方案不自动推荐，不改写或下单。");
    }
    /** 用户点击后创建模拟设施与障碍，仅地图查询真实，不写入真实核验结论。 */
    public JSONObject simulation(String owner)throws Exception{
        TravelPlanningService.requireOwner(owner);
        String city="南京",from="南京南站",to="南京站";
        JSONObject transit=amap.route(from,to,city,"transit"),driving=amap.route(from,to,city,"driving");
        String transitKey=transit.getJSONArray("alternatives").getJSONObject(0).getString("routeFingerprint");
        String drivingKey=driving.getJSONArray("alternatives").getJSONObject(0).getString("routeFingerprint");
        if(transitKey==null||drivingKey==null)throw new IllegalStateException("当前地图未提供路线几何指纹，不能创建绑定路线的模拟");
        String observed=TravelCaseStore.now().minusMinutes(1).toString(),expires=TravelCaseStore.now().plusDays(2).toString();
        var needs=saveNeeds(owner,"模拟：避楼梯出行",new Needs(true,null,null,null,null,null,null));
        List<String> entryIds=new ArrayList<>();
        for(String place:List.of(from,to)){
            var evidence=submitEvidence(owner,"模拟入口："+place,new Evidence(city,place,place,null,null,true,null,null,true,null,null,observed,expires,"USER:系统生成的模拟设施，非实地核验",List.of(),true));
            evidence.data().put("review","SIMULATION_CONFIRMED");store.update(evidence,evidence.data());entryIds.add(evidence.id());
        }
        List<String> legIds=new ArrayList<>();int index=0;
        for(String mode:List.of("transit","driving")){
            var evidence=submitEvidence(owner,"模拟路段："+mode,new Evidence(city,from,to,mode,index++==0?transitKey:drivingKey,true,true,null,null,null,null,observed,expires,"USER:系统生成的模拟通行条件，不用于真实出行",List.of(),true));
            evidence.data().put("review","SIMULATION_CONFIRMED");store.update(evidence,evidence.data());legIds.add(evidence.id());
        }
        String day=TravelCaseStore.now().toLocalDate().plusDays(1).toString();
        Stop a=new Stop("A",from,day+"T10:00:00",20,null,List.of(entryIds.get(0)),false,false,BigDecimal.ZERO);
        Stop b=new Stop("B",to,day+"T13:00:00",30,"transit",List.of(entryIds.get(1),legIds.get(0)),false,true,BigDecimal.ZERO);
        var before=check(owner,needs.id(),city,List.of(a,b),true);
        var barrier=reportBarrier(owner,new Barrier(List.of(legIds.get(0)),"模拟：原公交接驳通道电梯停用",observed,List.of(),true));
        var after=check(owner,needs.id(),city,List.of(a,b),true);
        Stop replacement=new Stop("B",to,b.startAt(),b.durationMinutes(),"driving",List.of(entryIds.get(1),legIds.get(1)),false,true,new BigDecimal("30"));
        var changed=replan(owner,needs.id(),city,List.of(barrier.id()),List.of(a,b),List.of(List.of(a,replacement)),new BigDecimal("50"),true);
        return JSONObject.of("simulated",true,"needsId",needs.id(),"barrierId",barrier.id(),"before",before,"after",after,"replan",changed,
                "notice","设施、障碍和30元额外费用均为模拟；仅高德地图查询真实，不自动写入正式行程或创建订单。");
    }

    private boolean trusted(String owner,TravelCaseStore.Case evidence,boolean simulated,List<String> unknown,LocalDateTime visitAt){
        var data=evidence.data();
        if(data.getBooleanValue("simulated")!=simulated||!("OWNER_CONFIRMED".equals(data.getString("review"))||simulated&&"SIMULATION_CONFIRMED".equals(data.getString("review")))
                ||!LocalDateTime.parse(data.getString("expiresAt")).isAfter(TravelCaseStore.now())
                ||LocalDateTime.parse(data.getString("expiresAt")).isBefore(visitAt))return false;
        boolean barrier=store.all(owner,"BARRIER").stream().anyMatch(item->!item.data().getBooleanValue("resolved")
                &&!"REJECTED".equals(item.data().getString("review"))&&item.data().getBooleanValue("simulated")==simulated
                &&item.data().getJSONArray("evidenceIds").contains(evidence.id()));
        if(barrier){unknown.add(evidence.id()+"：存在未解除或待核实的障碍报告");return false;}return true;
    }
    private static JSONObject proof(TravelCaseStore.Case value){return JSONObject.of("id",value.id(),"source",value.data().getString("source"),
            "review",value.data().getString("review"),"observedAt",value.data().getString("observedAt"),"expiresAt",value.data().getString("expiresAt"));}
    private static void validate(Needs needs,JSONObject evidence,boolean leg,String name,List<String> issues,List<String> unknown){
        if(Boolean.TRUE.equals(needs.avoidStairs()))flag(evidence.getBoolean("stepFree"),name+"无台阶",issues,unknown);
        if(Boolean.TRUE.equals(needs.needsElevator()))flag(evidence.getBoolean("elevatorAvailable"),name+"电梯",issues,unknown);
        if(!leg&&Boolean.TRUE.equals(needs.needsAccessibleToilet()))flag(evidence.getBoolean("accessibleToilet"),name+"无障碍卫生间",issues,unknown);
        if(needs.minDoorWidthCm()!=null){Double value=evidence.getDouble("doorWidthCm");if(value==null)unknown.add(name+"：门宽未测量");else if(value<needs.minDoorWidthCm())issues.add(name+"：门宽不足");}
        if(needs.maxSlopePercent()!=null){Double value=evidence.getDouble("slopePercent");if(value==null)unknown.add(name+"：坡度未测量");else if(value>needs.maxSlopePercent())issues.add(name+"：坡度超过个人上限");}
    }
    private static void flag(Boolean actual,String name,List<String> issues,List<String> unknown){
        if(actual==null)unknown.add(name+"：未知");else if(!actual)issues.add(name+"：不满足需求");
    }
    private void photos(String owner,List<String> ids){if(ids!=null){if(ids.size()>5)throw new IllegalArgumentException("每条最多5张照片");ids.forEach(id->files.requireOwner(owner,id));}}
}
