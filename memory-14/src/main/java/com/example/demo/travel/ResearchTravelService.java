package com.example.demo.travel;

import com.alibaba.fastjson2.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.*;
import java.util.*;

/** 研学任务、现场证据和结论引用形成可追溯报告，不把证据齐备当作结论正确。 */
@Service
@RequiredArgsConstructor
public class ResearchTravelService {
    private final TravelCaseStore store;
    private final TravelEvidenceFileService files;
    public record Task(String id,String title,String question,String place,List<String> requiredTypes) {}
    public record Submission(String taskId,String type,String content,String source,String photoId,String collectedAt,Boolean simulated) {}
    public record Answer(String taskId,String text,List<String> evidenceIds) {}
    private static final Set<String> TYPES=Set.of("PHOTO","NOTE","SOURCE");
    public TravelCaseStore.Case create(String owner,String title,List<Task> tasks){
        if(tasks==null||tasks.isEmpty()||tasks.size()>20)throw new IllegalArgumentException("研学计划须含1—20个任务");
        Set<String> ids=new HashSet<>();
        for(Task task:tasks){
            if(task==null)throw new IllegalArgumentException("任务为空");
            TravelCaseStore.text(task.id(),"任务编号",80);TravelCaseStore.text(task.title(),"任务标题",200);
            TravelCaseStore.text(task.question(),"研究问题",1000);TravelCaseStore.text(task.place(),"考察地点",300);
            if(!ids.add(task.id())||task.requiredTypes()==null||task.requiredTypes().isEmpty()||task.requiredTypes().stream().anyMatch(type->type==null||!TYPES.contains(type)))
                throw new IllegalArgumentException("任务编号重复或证据类型无效");
        }
        return store.create(owner,"RESEARCH",title,JSONObject.of("tasks",tasks,"submissions",new JSONArray(),"report",null));
    }
    public TravelCaseStore.Case submit(String owner,String id,Submission submission){
        var plan=store.get(owner,id,"RESEARCH");
        if(submission==null||submission.type()==null||!TYPES.contains(submission.type())||submission.simulated()==null)throw new IllegalArgumentException("须声明证据类型及是否模拟");
        task(plan,submission.taskId());TravelCaseStore.text(submission.content(),"现场记录",4000);
        var collected=TravelCaseStore.time(submission.collectedAt(),"日期时间");
        if(collected.isAfter(TravelCaseStore.now()))throw new IllegalArgumentException("采集时间不能在未来");
        if(submission.type().equals("PHOTO")||submission.photoId()!=null)files.requireOwner(owner,submission.photoId());
        if(submission.type().equals("SOURCE"))TravelCaseStore.link(submission.source());
        JSONObject data=(JSONObject)JSON.toJSON(submission);
        data.put("id",UUID.randomUUID().toString());data.put("review","PENDING");data.put("author",owner);
        if(plan.data().getJSONArray("submissions").size()>=200)throw new IllegalArgumentException("每份计划最多200条证据");
        plan.data().getJSONArray("submissions").add(data);plan.data().put("report",null);
        return store.update(plan,plan.data());
    }
    /** 人工页面执行核对；没有向模型暴露审核工具。 */
    public TravelCaseStore.Case review(String owner,String planId,String evidenceId,boolean accepted,String note){
        var plan=store.get(owner,planId,"RESEARCH");TravelCaseStore.text(note,"核对说明",1000);
        JSONObject evidence=plan.data().getJSONArray("submissions").stream().map(JSONObject.class::cast)
                .filter(item->evidenceId.equals(item.getString("id"))).findFirst().orElseThrow(()->new IllegalArgumentException("证据不存在"));
        evidence.put("review",accepted?"OWNER_CONFIRMED":"REJECTED");evidence.put("reviewNote",note);
        evidence.put("reviewedAt",TravelCaseStore.now().toString());plan.data().put("report",null);
        return store.update(plan,plan.data());
    }
    public TravelCaseStore.Case report(String owner,String planId,List<Answer> answers){
        var plan=store.get(owner,planId,"RESEARCH");
        if(answers==null||answers.isEmpty()||answers.size()>20)throw new IllegalArgumentException("请提供1—20个任务结论及证据引用");
        Map<String,Answer> byTask=new LinkedHashMap<>();
        for(Answer answer:answers){
            if(answer==null)throw new IllegalArgumentException("任务结论为空");
            task(plan,answer.taskId());TravelCaseStore.text(answer.text(),"任务结论",5000);
            if(byTask.put(answer.taskId(),answer)!=null)throw new IllegalArgumentException("任务结论重复");
        }
        List<JSONObject> sections=new ArrayList<>();boolean complete=true,simulated=false;
        for(Object raw:plan.data().getJSONArray("tasks")){
            JSONObject task=(JSONObject)JSON.toJSON(raw);String taskId=task.getString("id");
            Answer answer=byTask.get(taskId);List<String> pending=new ArrayList<>();List<JSONObject> refs=new ArrayList<>();
            Set<String> types=new HashSet<>();
            if(answer==null)pending.add("缺少任务结论");
            else if(answer.evidenceIds()==null||answer.evidenceIds().isEmpty())pending.add("结论未引用证据");
            else for(String evidenceId:new LinkedHashSet<>(answer.evidenceIds())){
                JSONObject evidence=plan.data().getJSONArray("submissions").stream().map(JSONObject.class::cast)
                        .filter(value->evidenceId.equals(value.getString("id"))&&taskId.equals(value.getString("taskId"))).findFirst()
                        .orElseThrow(()->new IllegalArgumentException("引用不存在、属于其他任务或无权访问的证据："+evidenceId));
                if(!"OWNER_CONFIRMED".equals(evidence.getString("review")))pending.add("证据尚未人工核对："+evidenceId);
                else types.add(evidence.getString("type"));
                simulated|=evidence.getBooleanValue("simulated");refs.add(evidence);
            }
            for(Object type:task.getJSONArray("requiredTypes"))if(!types.contains(type.toString()))pending.add("缺少已核对的"+type+"证据");
            complete&=pending.isEmpty();
            sections.add(JSONObject.of("taskId",taskId,"question",task.getString("question"),"answer",answer==null?null:answer.text(),
                    "references",refs,"pending",pending));
        }
        JSONObject report=JSONObject.of("status",complete?(simulated?"SIMULATION_EVIDENCE_COMPLETE":"EVIDENCE_COMPLETE"):"DRAFT",
                "sections",sections,"createdAt",TravelCaseStore.now().toString(),"notice",
                "本人核对不等于教师评分或学术事实核验；证据齐备仅证明引用链完整。模拟证据不能当真实考察成果。");
        plan.data().put("report",report);return store.update(plan,plan.data());
    }
    private static void task(TravelCaseStore.Case plan,String taskId){
        if(taskId==null||plan.data().getJSONArray("tasks").stream().map(raw->(JSONObject)JSON.toJSON(raw))
                .noneMatch(item->taskId.equals(item.getString("id"))))throw new IllegalArgumentException("任务编号不存在");
    }
}
