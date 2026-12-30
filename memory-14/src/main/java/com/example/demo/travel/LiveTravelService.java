package com.example.demo.travel;
import com.alibaba.fastjson2.*;
import com.example.demo.service.AmapService;
import com.example.demo.vision.VisionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** 连续定位仅保留当前点；主动提交观测才持久化带位置的照片记录。 */
@Service
@RequiredArgsConstructor
public class LiveTravelService {
    private final AmapService amap;
    private final TravelCaseStore cases;
    private final TravelEvidenceFileService files;
    private final VisionService vision;
    public record Fix(double longitude,double latitude,double accuracy,Long timestamp,Double heading,Double speed){}
    public record Frame(String photoId,Long capturedAt,Double cameraHeading){}
    private static final class Session {
        final String id=UUID.randomUUID().toString(),owner;volatile long updated=System.currentTimeMillis();
        long lastObserved=0,routeGeneration=0;JSONObject position,route,area;boolean observing=false,closed=false,paused=false;
        Session(String owner){this.owner=owner;}
    }
    private final Map<String,Session> sessions=new ConcurrentHashMap<>();
    public Map<String,String> start(String owner){
        TravelPlanningService.requireOwner(owner);long now=System.currentTimeMillis();
        sessions.entrySet().removeIf(entry->now-entry.getValue().updated>900000);
        if(sessions.values().stream().filter(value->owner.equals(value.owner)).count()>=4)throw new IllegalArgumentException("已有4个定位会话，请先停止不用的页面");
        Session state=new Session(owner);sessions.put(state.id,state);
        return Map.of("navigationId",state.id,"notice","仅前台且用户开启时定位；主动提交观测会保存拍摄位置，不保存连续轨迹。");
    }
    public void stop(String owner,String id){
        Session state=get(owner,id);synchronized(state){state.closed=true;state.position=null;state.route=null;state.area=null;}sessions.remove(id);
    }
    public void pause(String owner,String id){
        Session state=get(owner,id);synchronized(state){active(state);state.paused=true;}
    }
    public JSONObject update(String owner,String id,Fix fix)throws Exception{
        Session state=get(owner,id);long now=System.currentTimeMillis();
        if(fix==null||!Double.isFinite(fix.longitude())||!Double.isFinite(fix.latitude())||fix.longitude()<-180||fix.longitude()>180||fix.latitude()<-90||fix.latitude()>90
                ||!Double.isFinite(fix.accuracy())||fix.accuracy()<=0||fix.accuracy()>10000||fix.timestamp()==null||now-fix.timestamp()>60000||fix.timestamp()>now+5000
                ||fix.heading()!=null&&(!Double.isFinite(fix.heading())||fix.heading()<0||fix.heading()>=360)
                ||fix.speed()!=null&&(!Double.isFinite(fix.speed())||fix.speed()<0||fix.speed()>200))
            throw new IllegalArgumentException("定位坐标、时间或精度无效，请重新获取设备位置");
        synchronized(state){
            if(state.position!=null){
                long old=state.position.getLongValue("timestamp");if(fix.timestamp()<=old)return snapshot(owner,id);
                double moved=LiveRouteGeometry.distance(fix.longitude(),fix.latitude(),state.position.getDoubleValue("gpsLongitude"),state.position.getDoubleValue("gpsLatitude"));
                if(moved>Math.max(100,fix.accuracy()+state.position.getDoubleValue("accuracy"))&&moved/((fix.timestamp()-old)/1000.0)>12)
                    throw new IllegalArgumentException("设备位置明显跳点，请停下重新确认位置");
            }
        }
        JSONObject converted=amap.convertGps(fix.longitude(),fix.latitude());
        synchronized(state){
            active(state);
            if(state.paused)return snapshot(owner,id);
            if(state.position==null||fix.timestamp()>state.position.getLongValue("timestamp")){
                state.position=JSONObject.of("gpsLongitude",fix.longitude(),"gpsLatitude",fix.latitude(),"longitude",converted.getDouble("longitude"),"latitude",converted.getDouble("latitude"),
                        "accuracy",fix.accuracy(),"timestamp",fix.timestamp(),"heading",fix.heading(),"speed",fix.speed(),"coordinateSystem","GCJ02","source","DEVICE_SELF_REPORTED");
                state.updated=now;state.paused=false;
            }
        }
        return snapshot(owner,id);
    }
    public JSONObject snapshot(String owner,String id){
        Session state=get(owner,id);
        synchronized(state){
            active(state);JSONObject p=state.position==null?null:JSON.parseObject(state.position.toJSONString());
            long age=p==null?Long.MAX_VALUE:System.currentTimeMillis()-p.getLongValue("timestamp");
            String quality=p==null?"NO_FIX":age>30000?"STALE":p.getDoubleValue("accuracy")>20?"LOW_ACCURACY":"ROAD_LEVEL_REFERENCE";
            JSONObject guidance=JSONObject.of("status",quality,"notice","仅道路级参考，不能证明台阶、入口或过街安全。");
            if(p!=null&&quality.equals("ROAD_LEVEL_REFERENCE")&&state.route!=null){
                if(!state.route.getBooleanValue("geometryComplete"))guidance.put("status","INCOMPLETE_GEOMETRY");
                else{
                    JSONObject located=LiveRouteGeometry.locate(state.route,p.getDoubleValue("longitude"),p.getDoubleValue("latitude"),p.getDoubleValue("accuracy"));guidance.putAll(located);
                    JSONArray target=state.route.getJSONArray("target");
                    double distance=LiveRouteGeometry.distance(p.getDoubleValue("longitude"),p.getDoubleValue("latitude"),target.getDoubleValue(0),target.getDoubleValue(1));
                    if(located.getBooleanValue("ambiguous"))guidance.put("status","AMBIGUOUS_POSITION");
                    else if(located.getDoubleValue("distanceToRouteMeters")>Math.max(25,p.getDoubleValue("accuracy")*2))guidance.put("status","OFF_ROUTE");
                    else if(distance<Math.max(15,p.getDoubleValue("accuracy")))guidance.put("status","NEAR_DESTINATION");
                    else guidance.put("status","ON_ROUTE_REFERENCE");
                }
            }
            if(state.paused)guidance.put("notice","定位采集已暂停，仅为最近位置对应的路线参考；请回工作台继续定位后再行动。");
            return JSONObject.of("samplingState",state.paused?"PAUSED":"ACTIVE","navigationId",id,"position",p,"positionAgeSeconds",p==null?null:Math.max(0,age/1000),"quality",quality,"guidance",guidance,
                    "route",state.route,"area",state.area,"microEnvironmentStatus","NOT_GUARANTEED","notice","地图是道路数据库，相机只覆盖当前画面。离开页面后暂停采集并保留最近快照，超过30秒过期；结束出行清除会话，不提供后台定位。");
        }
    }
    public JSONObject route(String owner,String id,String city,String destination)throws Exception{
        Session state=get(owner,id);JSONObject p=fresh(state,20);long generation;
        synchronized(state){generation=++state.routeGeneration;}
        JSONObject route=amap.walkingAt(p.getDoubleValue("longitude"),p.getDoubleValue("latitude"),city,destination);
        synchronized(state){active(state);if(generation!=state.routeGeneration)throw new ResponseStatusException(HttpStatus.CONFLICT,"目标已变化，请读取最新路线");state.route=route;}
        return snapshot(owner,id);
    }
    public JSONObject area(String owner,String id,int radius)throws Exception{
        if(radius<30||radius>300)throw new IllegalArgumentException("半径须为30—300米");
        Session state=get(owner,id);JSONObject p=fresh(state,50);
        JSONObject result=amap.regionAt(p.getDoubleValue("longitude"),p.getDoubleValue("latitude"),radius);
        result.put("anchor",p);result.put("positionAtQuery",p.getLong("timestamp"));
        synchronized(state){active(state);state.area=result;}return result;
    }
    public TravelCaseStore.Case observe(String owner,String id,Frame frame)throws Exception{
        Session state=get(owner,id);JSONObject p=fresh(state,50);long now=System.currentTimeMillis();
        if(frame==null||frame.capturedAt()==null||now-frame.capturedAt()>15000||frame.capturedAt()>now+3000||Math.abs(frame.capturedAt()-p.getLongValue("timestamp"))>10000
                ||frame.cameraHeading()!=null&&(!Double.isFinite(frame.cameraHeading())||frame.cameraHeading()<0||frame.cameraHeading()>=360))
            throw new IllegalArgumentException("画面与定位时间不同步或朝向无效，请重新拍摄");
        if(Duration.between(files.uploadedAt(owner,frame.photoId()),TravelCaseStore.now()).getSeconds()>60)throw new IllegalArgumentException("附件不是本轮新上传照片，请勿用旧图充当当前环境");
        synchronized(state){
            active(state);if(state.observing||now-state.lastObserved<15000)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"区域观察正在进行或间隔不足15秒");
            state.observing=true;state.lastObserved=now;
        }
        try{
            String response=vision.analyzeImageWithCustomPrompt(files.read(owner,frame.photoId()),
                    "你是现场画面线索整理器，仅描述可见内容，不给出安全通行保证或过街指令。输出严格JSON对象："
                    +"visibleItems数组含kind(STEP/RAMP/CROSSING/OBSTRUCTION/WATER/PEOPLE/OTHER)、description、confidence(LOW/MEDIUM/HIGH)、可选box为[左,上,右,下]0到1归一化；uncertainties为字符串数组。"
                    +"保留遮挡、画外盲区及静态照片无法判断动态交通的限制。不推断电梯运行状态，不估算真实门宽、坡度或距离，不声称画面来自实时视频。");
            JSONObject analysis;
            try{
                String value=response.trim(),fence=String.valueOf((char)96).repeat(3);
                if(value.startsWith(fence))value=value.substring(value.indexOf('\n')+1,value.lastIndexOf(fence));
                analysis=JSON.parseObject(value);
                if(analysis.getJSONArray("visibleItems")==null||analysis.getJSONArray("uncertainties")==null||analysis.getJSONArray("visibleItems").size()>30)throw new IllegalArgumentException();
                for(Object raw:analysis.getJSONArray("visibleItems")){
                    JSONObject item=(JSONObject)raw;
                    if(item.getString("description")==null||!Set.of("STEP","RAMP","CROSSING","OBSTRUCTION","WATER","PEOPLE","OTHER").contains(item.getString("kind"))
                            ||!Set.of("LOW","MEDIUM","HIGH").contains(item.getString("confidence")))throw new IllegalArgumentException();
                    JSONArray box=item.getJSONArray("box");
                    if(box!=null&&(box.size()!=4||box.stream().anyMatch(x->!(x instanceof Number)||!Double.isFinite(((Number)x).doubleValue())||((Number)x).doubleValue()<0||((Number)x).doubleValue()>1)
                            ||box.getDoubleValue(0)>=box.getDoubleValue(2)||box.getDoubleValue(1)>=box.getDoubleValue(3)))item.remove("box");
                }
            }catch(Exception error){analysis=JSONObject.of("visibleItems",new JSONArray(),"uncertainties",List.of("视觉返回未形成可靠结构，不能据此判断环境"),"parseStatus","UNSTRUCTURED");}
            JSONObject data=JSONObject.of("navigationId",id,"photoId",frame.photoId(),"capturedAt",frame.capturedAt(),"anchor",p,"cameraHeading",frame.cameraHeading(),
                    "viewCoverage","SINGLE_FRAME_UNCALIBRATED","analysis",analysis,"review","PENDING","source","USER_DEVICE_FRAME_TIMESTAMP_NOT_ATTESTED","simulated",false,
                    "expiresAtEpoch",frame.capturedAt()+30000,"notice","设备和拍摄时间为客户端自报，未校验硬件真实性。单帧和未知视场不代表360度环境，未检出障碍不等于可通行。");
            synchronized(state){active(state);return cases.create(owner,"AREA_OBSERVATION","现场区域观察",data);}
        }finally{synchronized(state){state.observing=false;}}
    }
    public JSONObject observations(String owner,String id){
        Session state=get(owner,id);JSONObject p=fresh(state,50);List<JSONObject> nearby=new ArrayList<>();long now=System.currentTimeMillis();
        for(var item:cases.list(owner,"AREA_OBSERVATION")){
            JSONObject data=item.data(),anchor=data.getJSONObject("anchor");if(anchor==null)continue;
            double distance=LiveRouteGeometry.distance(p.getDoubleValue("longitude"),p.getDoubleValue("latitude"),anchor.getDoubleValue("longitude"),anchor.getDoubleValue("latitude"));
            if(distance>150)continue;
            nearby.add(JSONObject.of("id",item.id(),"data",data,"distanceFromCaptureMeters",Math.round(distance),"currentRelevance",
                    now>data.getLongValue("expiresAtEpoch")||distance>10||p.getDoubleValue("accuracy")>20?"STALE_OR_SPATIALLY_UNCERTAIN":"RECENT_FRAME_REFERENCE"));
            if(nearby.size()>=8)break;
        }
        return JSONObject.of("observations",nearby,"notice","移动超过10米、画面超过30秒或定位精度较低，不作为当前近场画面；即使新画面也存在盲区。");
    }
    public JSONObject assistant(String owner,String id,String scope)throws Exception{
        JSONObject state=snapshot(owner,id),result=JSONObject.of("quality",state.getString("quality"),"ageSeconds",state.get("positionAgeSeconds"),
                "guidance",state.getJSONObject("guidance"),"notice",state.getString("notice"));
        if(state.getJSONObject("position")!=null)result.put("accuracyMeters",state.getJSONObject("position").getDouble("accuracy"));
        result.put("samplingState",state.getString("samplingState"));
        result.put("sampledAt",state.getJSONObject("position")==null?null:state.getJSONObject("position").getLong("timestamp"));
        if(scope.equals("POSITION"))result.put("position",state.getJSONObject("position"));
        if(scope.equals("GUIDANCE"))result.put("route",state.getJSONObject("route"));
        if(scope.equals("AREA")){
            JSONObject region=area(owner,id,120);region=JSON.parseObject(region.toJSONString());region.remove("anchor");result.put("mapArea",region);
            JSONObject observations=observations(owner,id);for(Object raw:observations.getJSONArray("observations"))((JSONObject)raw).getJSONObject("data").remove("anchor");result.put("observations",observations);
        }
        return result;
    }
    private JSONObject fresh(Session state,double maxAccuracy){
        synchronized(state){
            active(state);if(state.position==null||System.currentTimeMillis()-state.position.getLongValue("timestamp")>30000)throw new IllegalArgumentException("没有30秒内设备位置，请先在工作台开启或刷新定位");
            if(state.position.getDoubleValue("accuracy")>maxAccuracy)throw new IllegalArgumentException("定位误差过大，请重新确认位置");
            return JSON.parseObject(state.position.toJSONString());
        }
    }
    private Session get(String owner,String id){
        TravelPlanningService.requireOwner(owner);Session state=id==null?null:sessions.get(id);
        if(state==null||!owner.equals(state.owner))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"当前设备定位会话不存在，请在工作台开启定位");
        if(System.currentTimeMillis()-state.updated>900000){sessions.remove(id);throw new ResponseStatusException(HttpStatus.GONE,"定位会话已过期");}return state;
    }
    private static void active(Session state){if(state.closed)throw new ResponseStatusException(HttpStatus.GONE,"定位已停止");}
}
