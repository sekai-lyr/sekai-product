package com.example.demo.travel;

import com.alibaba.fastjson2.*;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.*;
import java.math.BigDecimal;

/** 工作台与工具共用服务；审核仅由带明确确认的人工页面请求完成。 */
@RestController
@RequestMapping("/api/travel/lab")
@RequiredArgsConstructor
public class TravelLabController {
    private final TravelCaseStore store;
    private final AccessibleTravelService access;
    private final ResearchTravelService research;
    private final GroupTravelService groups;
    private final TravelEvidenceFileService files;
    public record NeedsRequest(String title,AccessibleTravelService.Needs needs) {}
    public record EvidenceRequest(String title,AccessibleTravelService.Evidence evidence) {}
    public record ReviewRequest(Boolean approved,Boolean humanConfirmed,String note) {}
    public record NoteRequest(String note) {}
    public record CheckRequest(String needsId,String city,List<AccessibleTravelService.Stop> stops,Boolean simulated) {}
    public record ReplanRequest(String needsId,String city,List<String> eventIds,List<AccessibleTravelService.Stop> original,
                                List<List<AccessibleTravelService.Stop>> candidates,BigDecimal extraBudget,Boolean simulated) {}
    public record ResearchRequest(String title,List<ResearchTravelService.Task> tasks) {}
    public record ReportRequest(List<ResearchTravelService.Answer> answers) {}
    public record TitleRequest(String title) {}
    public record InviteRequest(String username) {}
    public record ChoiceRequest(String candidateId) {}
    public record CandidatesRequest(List<GroupTravelService.Candidate> candidates) {}
    private String owner(HttpSession session){
        String owner=(String)session.getAttribute("user");TravelPlanningService.requireOwner(owner);return owner;
    }
    @PostMapping("/simulation")
    public JSONObject simulation(HttpSession session)throws Exception{return access.simulation(owner(session));}
    @GetMapping("/cases")
    public List<TravelCaseStore.Case> list(@RequestParam(required=false)String kind,HttpSession session){
        String owner=owner(session);return "GROUP".equals(kind)?groups.list(owner):store.list(owner,kind);
    }
    @GetMapping("/cases/{id}")
    public TravelCaseStore.Case get(@PathVariable String id,HttpSession session){
        String owner=owner(session);
        try{return store.get(owner,id,null);}catch(org.springframework.web.server.ResponseStatusException error){
            if(error.getStatusCode().value()!=404)throw error;return groups.get(owner,id);
        }
    }
    @PostMapping("/needs")
    public TravelCaseStore.Case needs(@RequestBody NeedsRequest request,HttpSession session){return access.saveNeeds(owner(session),request.title(),request.needs());}
    @PostMapping("/evidence")
    public TravelCaseStore.Case evidence(@RequestBody EvidenceRequest request,HttpSession session){return access.submitEvidence(owner(session),request.title(),request.evidence());}
    @PostMapping("/cases/{id}/review")
    public TravelCaseStore.Case review(@PathVariable String id,@RequestBody ReviewRequest request,HttpSession session){
        String owner=owner(session);human(request);return access.review(owner,id,request.approved(),request.note());
    }
    @PostMapping("/barriers")
    public TravelCaseStore.Case barrier(@RequestBody AccessibleTravelService.Barrier request,HttpSession session){return access.reportBarrier(owner(session),request);}
    @PostMapping("/barriers/{id}/resolve")
    public TravelCaseStore.Case resolve(@PathVariable String id,@RequestBody NoteRequest request,HttpSession session){return access.resolveBarrier(owner(session),id,request.note());}
    @PostMapping("/access-check")
    public JSONObject check(@RequestBody CheckRequest request,HttpSession session){
        if(request.simulated()==null)throw new IllegalArgumentException("须声明是否模拟");return access.check(owner(session),request.needsId(),request.city(),request.stops(),request.simulated());
    }
    @PostMapping("/replan")
    public JSONObject replan(@RequestBody ReplanRequest request,HttpSession session){
        if(request.simulated()==null)throw new IllegalArgumentException("须声明是否模拟");return access.replan(owner(session),request.needsId(),request.city(),request.eventIds(),request.original(),request.candidates(),request.extraBudget(),request.simulated());
    }
    @PostMapping("/research")
    public TravelCaseStore.Case createResearch(@RequestBody ResearchRequest request,HttpSession session){return research.create(owner(session),request.title(),request.tasks());}
    @PostMapping("/research/{id}/evidence")
    public TravelCaseStore.Case researchEvidence(@PathVariable String id,@RequestBody ResearchTravelService.Submission request,HttpSession session){return research.submit(owner(session),id,request);}
    @PostMapping("/research/{id}/evidence/{evidenceId}/review")
    public TravelCaseStore.Case reviewResearch(@PathVariable String id,@PathVariable String evidenceId,@RequestBody ReviewRequest request,HttpSession session){
        String owner=owner(session);human(request);return research.review(owner,id,evidenceId,request.approved(),request.note());
    }
    @PostMapping("/research/{id}/report")
    public TravelCaseStore.Case report(@PathVariable String id,@RequestBody ReportRequest request,HttpSession session){return research.report(owner(session),id,request.answers());}
    @GetMapping("/research/{id}/report")
    public ResponseEntity<String> export(@PathVariable String id,HttpSession session){
        var item=store.get(owner(session),id,"RESEARCH");JSONObject report=item.data().getJSONObject("report");
        if(report==null)throw new IllegalArgumentException("尚未生成报告");
        StringBuilder text=new StringBuilder("# ").append(item.title()).append("\n\n状态：").append(report.getString("status")).append("\n\n");
        for(Object raw:report.getJSONArray("sections")){
            var section=(JSONObject)raw;text.append("## ").append(section.getString("question")).append("\n\n")
                    .append(Objects.toString(section.getString("answer"),"待补充")).append("\n\n");
            for(Object ref:section.getJSONArray("references")){var row=(JSONObject)ref;text.append("- 证据 ").append(row.getString("id"))
                    .append("：").append(row.getString("content")).append("；来源：").append(Objects.toString(row.getString("source"),"现场记录"))
                    .append("；核对：").append(row.getString("review")).append("；模拟：").append(row.getBooleanValue("simulated")).append("\n");}
            text.append("\n待补充：").append(section.getJSONArray("pending")).append("\n\n");
        }
        text.append(report.getString("notice"));
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename=research-report.md")
                .contentType(MediaType.parseMediaType("text/markdown;charset=UTF-8")).body(text.toString());
    }
    @PostMapping("/groups")
    public TravelCaseStore.Case createGroup(@RequestBody TitleRequest request,HttpSession session){return groups.create(owner(session),request.title());}
    @PostMapping("/groups/{id}/invite")
    public Map<String,Boolean> invite(@PathVariable String id,@RequestBody InviteRequest request,HttpSession session){groups.invite(owner(session),id,request.username());return Map.of("invited",true);}
    @GetMapping("/invitations")
    public List<Map<String,String>> invitations(HttpSession session){return groups.invitations(owner(session));}
    @PostMapping("/groups/{id}/join")
    public TravelCaseStore.Case join(@PathVariable String id,HttpSession session){return groups.join(owner(session),id);}
    @PostMapping("/groups/{id}/leave")
    public Map<String,Boolean> leave(@PathVariable String id,HttpSession session){groups.leave(owner(session),id);return Map.of("left",true);}
    @GetMapping("/groups/{id}/members")
    public List<Map<String,Object>> members(@PathVariable String id,HttpSession session){return groups.memberStatus(owner(session),id);}
    @PostMapping("/groups/{id}/constraints")
    public TravelCaseStore.Case constraints(@PathVariable String id,@RequestBody GroupTravelService.Constraints request,HttpSession session){return groups.setConstraints(owner(session),id,request);}
    @PostMapping("/groups/{id}/compare")
    public JSONObject compare(@PathVariable String id,@RequestBody CandidatesRequest request,HttpSession session){return groups.compare(owner(session),id,request.candidates());}
    @PostMapping("/groups/{id}/confirm")
    public TravelCaseStore.Case confirm(@PathVariable String id,@RequestBody ChoiceRequest request,HttpSession session){return groups.confirm(owner(session),id,request.candidateId());}
    @PostMapping("/photos")
    public Map<String,String> photo(@RequestParam("file")MultipartFile file,HttpSession session)throws Exception{return files.upload(owner(session),file);}
    @GetMapping("/photos/{id}")
    public ResponseEntity<byte[]> photo(@PathVariable String id,HttpSession session)throws Exception{
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).header(HttpHeaders.CACHE_CONTROL,"private, no-store")
                .header("X-Content-Type-Options","nosniff").body(files.read(owner(session),id));
    }
    private static void human(ReviewRequest request){
        if(!Boolean.TRUE.equals(request.humanConfirmed())||request.approved()==null)throw new IllegalArgumentException("需用户明确勾选本人已核对");
    }
    @ExceptionHandler({IllegalArgumentException.class,java.time.DateTimeException.class,com.alibaba.fastjson2.JSONException.class})
    public ResponseEntity<Map<String,String>> invalid(RuntimeException error){
        return ResponseEntity.badRequest().body(Map.of("error",Objects.toString(error.getMessage(),"参数无效")));
    }
}
