package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.travel.*;
import com.example.demo.vision.VisionService;
import lombok.RequiredArgsConstructor;
import org.springframework.ai.tool.annotation.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.*;

/** 场景工具与普通旅行工具共用原生Spring AI注册表；人工核对不暴露给模型。 */
@Service
@RequiredArgsConstructor
public class TravelLabTools {
    private final AccessibleTravelService access;
    private final ResearchTravelService research;
    private final GroupTravelService groups;
    private final TravelCaseStore cases;
    private final TravelEvidenceFileService files;
    private final VisionService vision;
    private final LiveTravelService live;
    private String owner(){return UserContextHolder.getUserId();}

    @Tool(description="读取当前浏览器已授权定位的精度、时间和状态，不猜测位置、不调用IP定位。用户需先在/travel-lab开启设备定位。无新位置或精度不足时明确说明，不声称掌握现场。")
    public JSONObject getLiveTravelPosition()throws Exception{return live.assistant(owner(),UserContextHolder.getNavigationId(),"POSITION");}
    @Tool(description="查询当前设备位置周围120米的道路、路口和地点数据库资料，以及本人近期照片观测。地图资料不代表实时设施状态；过期、移动、盲区必须说明，不因为没有检出障碍就判断可通行。")
    public JSONObject getLiveTravelArea()throws Exception{return live.assistant(owner(),UserContextHolder.getNavigationId(),"AREA");}
    @Tool(description="读取当前设备的道路级步行路线参考、偏离或靠近目标区域状态。需要先在工作台指定目标入口并获取路线；低精度、过期、交叉路段歧义时不提供确定指引，不能保证安全过街或无台阶。")
    public JSONObject getLiveWalkingGuidance()throws Exception{return live.assistant(owner(),UserContextHolder.getNavigationId(),"GUIDANCE");}
    @Tool(description="仅用户主动拍摄并授权分析时整理本轮区域照片线索。附件须新上传、拍摄和当前定位同步。photoId为本人附件，capturedAt为设备毫秒时间戳，cameraHeading可为空；移动方向不是镜头朝向。返回待核对可见线索，不把旧图或未校准视场当周围全景。")
    public JSONObject inspectLiveTravelRegion(@ToolParam(description="本轮本人照片编号")String photoId,
            @ToolParam(description="用户设备报告的拍摄毫秒时间戳")Long capturedAt,
            @ToolParam(description="已知镜头朝向0—360度，未知留空",required=false)Double cameraHeading)throws Exception{
        var item=live.observe(owner(),UserContextHolder.getNavigationId(),new LiveTravelService.Frame(photoId,capturedAt,cameraHeading));
        var data=JSON.parseObject(item.data().toJSONString());data.remove("anchor");return JSONObject.of("id",item.id(),"data",data);
    }

    @Tool(description="用户确认本次通行功能需求后保存。needsJson字段avoidStairs,needsElevator,maxContinuousWalkMinutes,restEveryMinutes,minDoorWidthCm,maxSlopePercent,needsAccessibleToilet；未知留null，不推测诊断，返回需求编号。")
    public TravelCaseStore.Case saveMobilityNeeds(@ToolParam(description="本次需求标题")String title,@ToolParam(description="已确认功能需求JSON对象")String needsJson){
        return access.saveNeeds(owner(),title,JSON.parseObject(needsJson,AccessibleTravelService.Needs.class));
    }
    @Tool(description="提交待人工核对的入口或路段证据。evidenceJson含city,from,to(地点入口from=to),mode,routeFingerprint(由getTravelRoute取得当前路线),stepFree,elevatorAvailable,accessibleToilet,restSeat,doorWidthCm,slopePercent,observedAt,expiresAt(北京时间ISO),source(URL或USER:说明),photoIds(本人已上传附件编号数组),simulated。不能据照片猜测隐藏设施或尺寸。只创建PENDING，用户须在/travel-lab人工核对。")
    public TravelCaseStore.Case submitAccessEvidence(@ToolParam(description="证据标题")String title,@ToolParam(description="证据JSON对象")String evidenceJson){
        return access.submitEvidence(owner(),title,JSON.parseObject(evidenceJson,AccessibleTravelService.Evidence.class));
    }
    @Tool(description="按城市和地点查询本人已录入的无障碍证据，返回来源、有效期、本人核对状态及模拟标签，不冒充公共城市数据库。")
    public List<TravelCaseStore.Case> findAccessEvidence(@ToolParam(description="城市")String city,@ToolParam(description="地点关键词")String query){return access.lookup(owner(),city,query);}
    @Tool(description="检查通行需求与入口、路段、路线和休息点。stopsJson数组含stopId,address,startAt(北京时间ISO),durationMinutes,modeFromPrevious(walking/transit/driving),evidenceIds,restStop,locked,additionalCost,activityWalkMinutes(活动内步行分钟，由用户确认，未知留null)。需需求真实编号，路段证据须绑定当前地图指纹。公交接驳步行未知会保留待核实，不宣称轮椅安全。simulated必须明确，模拟数据不用于真实出行。")
    public JSONObject checkAccessibleTrip(@ToolParam(description="需求编号")String needsId,@ToolParam(description="城市")String city,@ToolParam(description="时间点JSON数组")String stopsJson,@ToolParam(description="是否模拟检查")boolean simulated){
        return access.check(owner(),needsId,city,JSON.parseArray(stopsJson,AccessibleTravelService.Stop.class),simulated);
    }
    @Tool(description="上报本人证据范围内的障碍，先创建待核对报告，不当作实时监控事实。barrierJson含evidenceIds,description,observedAt,photoIds,simulated；真实与模拟必须匹配。相关证据在报告解除前保留待核实。")
    public TravelCaseStore.Case reportTravelBarrier(@ToolParam(description="障碍报告JSON对象")String barrierJson){return access.reportBarrier(owner(),JSON.parseObject(barrierJson,AccessibleTravelService.Barrier.class));}
    @Tool(description="对已上报障碍比较1—3份局部调整候选，不生成凭空设施或自动修改原行程。originalJson和candidatesJson沿用checkAccessibleTrip时间点结构，候选各站须明确additionalCost；eventIdsJson为本人有效障碍编号数组。保留原locked事项时间地点，满足已核实硬约束，再按最少变更与最低额外费用推荐。待核实候选不推荐。")
    public JSONObject replanAccessibleTrip(@ToolParam(description="需求编号")String needsId,@ToolParam(description="城市")String city,
            @ToolParam(description="障碍编号JSON数组")String eventIdsJson,@ToolParam(description="原行程JSON数组")String originalJson,
            @ToolParam(description="候选二维JSON数组")String candidatesJson,@ToolParam(description="额外人民币预算上限")BigDecimal extraBudget,@ToolParam(description="是否模拟")boolean simulated){
        var arrays=JSON.parseArray(candidatesJson);List<List<AccessibleTravelService.Stop>> candidates=new ArrayList<>();
        for(Object raw:arrays)candidates.add(JSON.parseArray(JSON.toJSONString(raw),AccessibleTravelService.Stop.class));
        return access.replan(owner(),needsId,city,JSON.parseArray(eventIdsJson,String.class),JSON.parseArray(originalJson,AccessibleTravelService.Stop.class),candidates,extraBudget,simulated);
    }
    @Tool(description="分析本人在旅行工作台上传的照片，仅整理可见文字和设施线索。不测量真实坡度/门宽，不推断隐藏电梯、全程通行或自动完成人工核对。")
    public String inspectFieldPhoto(@ToolParam(description="本人现场照片附件编号")String photoId,@ToolParam(description="要检查的可见内容")String question)throws Exception{
        return vision.analyzeImageWithCustomPrompt(files.read(owner(),photoId),"仅根据照片中可见内容回答："+question
                +"。不根据单张照片推断整段路线无障碍，不估算真实尺寸、坡度，不声称设施在运行；不确定明确说未知。本结果为待人工核对的线索。");
    }
    @Tool(description="将已确认的研学目标分解并保存为1—20个实地任务。tasksJson数组含id,title,question,place,requiredTypes(PHOTO/NOTE/SOURCE数组)。先问课程目标、对象、时间和地点，不编造教师要求。")
    public TravelCaseStore.Case createResearchPlan(@ToolParam(description="研学标题")String title,@ToolParam(description="任务JSON数组")String tasksJson){return research.create(owner(),title,JSON.parseArray(tasksJson,ResearchTravelService.Task.class));}
    @Tool(description="提交某研学任务的现场证据，submissionJson含taskId,type(PHOTO/NOTE/SOURCE),content,source,photoId,collectedAt(北京时间ISO),simulated。照片须本人已上传，来源链接不得凭空生成。先保存PENDING，人工核对后才能作为报告完整证据。")
    public TravelCaseStore.Case submitResearchEvidence(@ToolParam(description="计划编号")String planId,@ToolParam(description="证据JSON对象")String submissionJson){return research.submit(owner(),planId,JSON.parseObject(submissionJson,ResearchTravelService.Submission.class));}
    @Tool(description="根据研学任务和证据生成可溯源报告。answersJson数组含taskId,text,evidenceIds；每个结论须引用属于该任务的真实证据编号。缺项/未核对为DRAFT；齐备仅说明证据链完整，不代表教师评分或结论已通过事实核验。")
    public TravelCaseStore.Case buildResearchReport(@ToolParam(description="计划编号")String planId,@ToolParam(description="结论与引用JSON数组")String answersJson){return research.report(owner(),planId,JSON.parseArray(answersJson,ResearchTravelService.Answer.class));}
    @Tool(description="用户明确创建多人出行协商组。加入者提交的功能约束会向同组成员展示，先说明共享范围；组织者不能代替其他账号接受邀请或确认方案。")
    public TravelCaseStore.Case createTravelGroup(@ToolParam(description="协商组标题")String title){return groups.create(owner(),title);}
    @Tool(description="组织者邀请指定账号加入协商组，只创建站内邀请，不发送外部消息。对方需本人登录并接受，未接受者不能读取组内条件。")
    public String inviteTravelGroupMember(@ToolParam(description="组编号")String groupId,@ToolParam(description="对方账号名")String username){groups.invite(owner(),groupId,username);return "站内邀请已创建，请对方登录旅行工作台查看并自行接受。";}
    @Tool(description="查看当前登录账号收到的待接受协商邀请。")
    public List<Map<String,String>> listTravelGroupInvitations(){return groups.invitations(owner());}
    @Tool(description="仅用户本人明确同意共享功能约束并加入时，接受本人收到的邀请。不能替其他成员加入。")
    public TravelCaseStore.Case joinTravelGroup(@ToolParam(description="待接受邀请的组编号")String groupId){return groups.join(owner(),groupId);}
    @Tool(description="保存当前登录成员自己的约束，不能替其他成员提交。constraintsJson含budgetLimit(本人全程预算),availableFrom,availableUntil(北京时间ISO),maxWalkMinutes,requiredTags,preferredTags,avoidTags。没偏好的标签明确为空数组，缺少预算/时间/步行限制先问。变更会重置全组方案确认。")
    public TravelCaseStore.Case setMyGroupConstraints(@ToolParam(description="组编号")String groupId,@ToolParam(description="本人约束JSON对象")String constraintsJson){return groups.setConstraints(owner(),groupId,JSON.parseObject(constraintsJson,GroupTravelService.Constraints.class));}
    @Tool(description="组织者比较并保存1—10个候选，替换候选会清除旧确认。candidatesJson含id,title,startAt,endAt,costPerPerson,maxContinuousWalkMinutes,tags,source(URL或USER:依据)。先排除任何成员硬约束冲突，再比较最不满意者与全组未满足偏好数量、人均费用。费用、步行和标签为有来源的提供数据，未知时先补齐，不能用0代填或虚构已核实。")
    public JSONObject compareGroupTravelPlans(@ToolParam(description="组编号")String groupId,@ToolParam(description="候选JSON数组")String candidatesJson){return groups.compare(owner(),groupId,JSON.parseArray(candidatesJson,GroupTravelService.Candidate.class));}
    @Tool(description="当前成员本人明确选择时确认一个可行候选。仅全体已加入成员选择同一候选后才标记达成一致，推荐不能代替共同确认。")
    public TravelCaseStore.Case confirmGroupTravelPlan(@ToolParam(description="组编号")String groupId,@ToolParam(description="候选真实编号")String candidateId){return groups.confirm(owner(),groupId,candidateId);}
    @Tool(description="读取本人无障碍/研学项目或本人已加入的协商组，使用返回的真实编号继续处理，不猜编号。")
    public Map<String,Object> getTravelCase(@ToolParam(description="项目真实编号")String caseId){
        try{var value=cases.get(owner(),caseId,null);return value.kind().equals("GROUP")?Map.of("case",value,"members",groups.memberStatus(owner(),caseId)):Map.of("case",value);}catch(org.springframework.web.server.ResponseStatusException error){
            if(error.getStatusCode().value()!=404)throw error;return Map.of("case",groups.get(owner(),caseId),"members",groups.memberStatus(owner(),caseId));
        }
    }
    @Tool(description="列出本人项目。kind为ACCESS_NEED/ACCESS_EVIDENCE/BARRIER/RESEARCH/GROUP；GROUP含本人已接受加入的组。")
    public List<TravelCaseStore.Case> listTravelCases(@ToolParam(description="项目类别")String kind){return "GROUP".equals(kind)?groups.list(owner()):cases.list(owner(),kind);}
}
