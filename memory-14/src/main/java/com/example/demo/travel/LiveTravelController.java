package com.example.demo.travel;
import com.alibaba.fastjson2.JSONObject;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/travel/live")
@RequiredArgsConstructor
public class LiveTravelController {
    public static final String SESSION_KEY="travelNavigationId";
    private final LiveTravelService live;
    public record RouteRequest(String city,String destination){}
    private String owner(HttpSession session){String user=(String)session.getAttribute("user");TravelPlanningService.requireOwner(user);return user;}
    private String current(HttpSession session){
        owner(session);String id=(String)session.getAttribute(SESSION_KEY);
        if(id==null)throw new IllegalArgumentException("请先在工作台开启定位");return id;
    }
    @PostMapping("/session")
    public Map<String,String> start(HttpSession session){
        String user=owner(session),previous=(String)session.getAttribute(SESSION_KEY);
        if(previous!=null)try{live.stop(user,previous);}catch(org.springframework.web.server.ResponseStatusException ignored){/*旧会话已过期*/}
        var result=live.start(user);session.setAttribute(SESSION_KEY,result.get("navigationId"));return result;
    }
    @PostMapping("/pause")
    public Map<String,Boolean> pause(HttpSession session){
        String user=owner(session),id=(String)session.getAttribute(SESSION_KEY);
        if(id!=null)try{live.pause(user,id);}catch(org.springframework.web.server.ResponseStatusException ignored){/*过期会话不再保留*/}
        return Map.of("paused",true);
    }
    @DeleteMapping("/session")
    public Map<String,Boolean> stop(HttpSession session){
        String owner=owner(session),id=(String)session.getAttribute(SESSION_KEY);session.removeAttribute(SESSION_KEY);
        if(id!=null)try{live.stop(owner,id);}catch(org.springframework.web.server.ResponseStatusException ignored){/*幂等停止*/}
        return Map.of("stopped",true);
    }
    @PostMapping("/position")
    public JSONObject position(@RequestBody LiveTravelService.Fix fix,HttpSession session)throws Exception{return live.update(owner(session),current(session),fix);}
    @GetMapping("/state")
    public JSONObject state(HttpSession session){return live.snapshot(owner(session),current(session));}
    @PostMapping("/route")
    public JSONObject route(@RequestBody RouteRequest request,HttpSession session)throws Exception{return live.route(owner(session),current(session),request.city(),request.destination());}
    @GetMapping("/area")
    public JSONObject area(@RequestParam(defaultValue="120")int radius,HttpSession session)throws Exception{return live.area(owner(session),current(session),radius);}
    @PostMapping("/observe")
    public TravelCaseStore.Case observe(@RequestBody LiveTravelService.Frame frame,HttpSession session)throws Exception{return live.observe(owner(session),current(session),frame);}
    @GetMapping("/observations")
    public JSONObject observations(HttpSession session){return live.observations(owner(session),current(session));}
    @ExceptionHandler({IllegalArgumentException.class,java.time.DateTimeException.class})
    public ResponseEntity<Map<String,String>> invalid(RuntimeException error){return ResponseEntity.badRequest().body(Map.of("error",Objects.toString(error.getMessage(),"定位请求无效")));}
}
