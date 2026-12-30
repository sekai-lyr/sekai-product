package com.example.demo.ai;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import com.example.demo.service.AmapService;
import com.example.demo.travel.FlyaiTravelService;
import com.example.demo.travel.ItineraryService;
import com.example.demo.travel.TravelBudgetService;
import com.example.demo.travel.TravelFeasibilityService;
import com.example.demo.travel.TravelPlanningService;
import com.example.demo.travel.TravelPreferenceService;
import com.example.demo.travel.WeatherTravelService;
import lombok.RequiredArgsConstructor;
import org.slf4j.LoggerFactory;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * 旅行助手专用工具。
 *
 * <p>与 {@link SpringAiTools} 的通用工具（时间 / 天气 / 联网 / 文件 / 生图 / 语音 / 定位）
 * 合并注册，但本类只承载 travel 业务工具，避免与通用工具重名。
 */
@Service
@RequiredArgsConstructor
public class TravelTools {

    private final ConversationImageService conversationImageService;
    private final TravelPlanningService travelPlanningService;
    private final ItineraryService itineraries;
    private final WeatherTravelService weatherTravelService;
    private final TravelPreferenceService travelPreferences;
    private final TravelBudgetService travelBudget;
    private final TravelFeasibilityService travelFeasibility;
    private final FlyaiTravelService flyai;
    private final AmapService amapService;

    @Tool(description = "查看当前登录用户主动保存的长期旅行偏好。个性化推荐前按需读取，未知字段不能假定没有；本轮表达优先于档案。")
    public Map<String, String> getTravelPreferences() {
        return travelPreferences.get(UserContextHolder.getUserId());
    }

    @Tool(description = "仅用户明确要求记住或保存偏好时，修改当前用户的长期档案。不要自动保存推测或仅限本次的条件。"
            + "preferencesJson为对象，支持clothingStyle穿衣风格、temperatureSensitivity怕冷怕热、cuisinePreferences口味、"
            + "dietaryRestrictions忌口过敏、foodBudgetPerPerson人均餐费、hotelBudgetPerNight每晚房费、roomPreferences房型、"
            + "preferredArea住宿区域、transportMode交通偏好、accessibilityNeeds无障碍需求；值为字符串，仅提交变化项，null删除该项。")
    public Map<String, String> updateTravelPreferences(@ToolParam(description = "用户明确要求保存的偏好JSON对象") String preferencesJson) {
        return travelPreferences.update(UserContextHolder.getUserId(), JSON.parseObject(preferencesJson,
                new com.alibaba.fastjson2.TypeReference<Map<String, String>>() {}));
    }

    @Tool(description = "按用户明确要求删除当前用户的长期偏好。fieldsJson为字段名数组，全部清空用[\"ALL\"]，不能因本轮临时改动自动删除档案。")
    public Map<String, String> deleteTravelPreferences(@ToolParam(description = "要删除的字段JSON数组，或[\"ALL\"]") String fieldsJson) {
        return travelPreferences.delete(UserContextHolder.getUserId(), JSON.parseArray(fieldsJson, String.class));
    }

    @Tool(description = "人民币旅行预算核算，分交通TRANSPORT、住宿STAY、餐饮FOOD、门票TICKETS及其他OTHER。"
            + "先确认总预算、人数/房晚/餐次数量与单价来源。expensesJson数组元素含category,name,unitAmount,quantity,estimated,source；"
            + "例如{\"category\":\"STAY\",\"name\":\"住宿\",\"unitAmount\":300,\"quantity\":2,\"estimated\":true,\"source\":\"用户估算，每间房每晚\"}。"
            + "数量应包含所需人数、房间或晚数，未知单价填null，不编造价格；确认不产生的类别填0元明细。返回分类汇总、超支和缺项，不创建订单。")
    public Map<String, Object> calculateTravelBudget(@ToolParam(description = "已确认的人民币总预算") BigDecimal totalBudget,
            @ToolParam(description = "费用JSON数组，区分实际报价和估算，未知单价为null") String expensesJson) {
        return travelBudget.calculate(totalBudget, JSON.parseArray(expensesJson, TravelBudgetService.Expense.class));
    }

    @Tool(description = "检查行程草案的时间、真实路线、开放时间和预约条件，最多8个地点，较长行程分段。"
            + "stopsJson数组元素含name,address,startAt(北京时间ISO),durationMinutes,modeFromPrevious(walking/transit/driving，首站无需),"
            + "openAt,closeAt(含日期的ISO开放窗口),reservationRequired,reservationConfirmed,ruleSource(来源URL或USER:用户提供),"
            + "ruleCheckedOn(核对日期yyyy-MM-dd)。未知字段留null，不虚构已预约或开放规则。"
            + "缺规则时最多检索2个地点并返回来源摘要，先阅读核实再补入规则重查；INCOMPLETE不能说行程已通过。只检查不改动行程。")
    public Map<String, Object> checkTravelFeasibility(@ToolParam(description = "已确认城市") String city,
            @ToolParam(description = "按先后顺序的地点与时间、交通及有来源的开放预约规则JSON数组") String stopsJson) {
        return travelFeasibility.check(city, JSON.parseArray(stopsJson, TravelFeasibilityService.Stop.class));
    }

    @Tool(name = "analyzeConversationImage", description = "Re-open an image uploaded in this conversation. Use for visual follow-up questions and corrections; do not guess from earlier text. Empty imageId uses the latest image. This tool analyzes images, it does not edit them.")
    public String analyzeConversationImage(
            @ToolParam(description = "What to check in the original image") String question,
            @ToolParam(description = "Image ID from runtime context; empty uses latest", required = false) String imageId) throws Exception {
        String conversationId = UserContextHolder.getConversationId();
        AssistantProfile profile = AssistantProfile.resolve(AssistantProfile.knowledgeDomain(conversationId));
        return conversationImageService.analyze(profile, conversationId, null, imageId, question).content();
    }

    @Tool(description = "查询指定城市和地点周边的餐厅、酒店、地铁站等，返回地址、距离和地图入口。"
            + "不代表实时营业、无过敏原或有空房，不使用城市中心假冒用户位置。")
    public JSONObject searchNearbyTravelPlaces(@ToolParam(description = "城市") String city,
            @ToolParam(description = "明确的查询中心，如酒店或景点；仅知道城市时可填城市并说明范围") String anchor,
            @ToolParam(description = "地点关键词，如餐饮、酒店、地铁站，可附用户口味") String keyword) throws Exception {
        return weatherTravelService.nearby(city, anchor, keyword);
    }

    @Tool(description = "高德路线规划和导航入口，查询步行、公交地铁或驾车的实际距离、估算耗时与路线。"
            + "先从聊天上下文确认城市和明确起终点，不猜测用户位置；返回的是一次查询，不是后台持续导航。")
    public JSONObject getTravelRoute(@ToolParam(description = "所在城市") String city,
            @ToolParam(description = "明确出发地点") String origin,
            @ToolParam(description = "明确目的地点") String destination,
            @ToolParam(description = "用户选择的walking步行、transit公交地铁、driving驾车；未表达交通偏好时先询问，推荐方式须说明依据") String mode) throws Exception {
        return amapService.route(origin, destination, city, mode);
    }

    @Tool(description = "把已确定的行程落成结构化逐日时间线并保存。只提交已经和用户确认过的日期与时间点；"
            + "实时车次、票价、开放时间先用 searchTravelTickets / webSearch 核实再写进 activity。"
            + "stopsJson 是 JSON 数组，元素形如 {\"date\":\"2026-11-28\",\"time\":\"08:00\",\"activity\":\"南京南站乘 G7603 至杭州东\",\"durationMinutes\":95,\"transport\":\"高铁 1.5h\"}；"
            + "time 可留空表示时段待定，durationMinutes 用于推算衔接空档。返回逐日时间线、行程编号与转提醒/清单入口。")
    public String planTravelItinerary(
            @ToolParam(description = "行程标题，如「南京—杭州周末两日」") String title,
            @ToolParam(description = "目的地城市") String city,
            @ToolParam(description = "时间点 JSON 数组，见工具说明") String stopsJson) {
        List<ItineraryService.Stop> stops = new ArrayList<>();
        try {
            var array = JSON.parseArray(stopsJson == null ? "[]" : stopsJson);
            for (int i = 0; i < array.size(); i++) {
                var row = array.getJSONObject(i);
                if (row == null) continue;
                stops.add(new ItineraryService.Stop(row.getString("date"), row.getString("time"),
                        row.getString("activity"), row.getInteger("durationMinutes"), row.getString("transport")));
            }
        } catch (RuntimeException error) {
            return "行程没有保存：stopsJson 不是合法的 JSON 数组（" + error.getMessage() + "）。请修正后重试，或直接把行程写成文字给用户。";
        }
        return itineraries.create(UserContextHolder.getUserId(), title, city, stops);
    }

    @Tool(description = "把已保存的行程一键转成日历提醒：每个时间点一条，交通类提前 60 分钟、游览类提前 30 分钟，"
            + "已建过的不会重复创建。需先用 planTravelItinerary / listTravelPlans 拿到真实行程编号。")
    public String itineraryToReminders(@ToolParam(description = "行程记录的真实编号") String itineraryId) {
        var result = itineraries.toReminders(UserContextHolder.getUserId(), itineraryId);
        return JSON.toJSONString(result);
    }

    @Tool(description = "按行程生成本次出行的物品清单（证件/装备/交通/住宿/预约/应急分组），未联网，"
            + "天气相关用品需另调 getWeather 后补充。需真实行程编号。")
    public String itineraryChecklist(@ToolParam(description = "行程记录的真实编号") String itineraryId) {
        var result = itineraries.checklist(UserContextHolder.getUserId(), itineraryId);
        return result.get("text").toString();
    }

    @Tool(description = "创建旅行日历提醒。仅用户明确要求提醒且时间已确认时调用；时间为北京时间。网页打开时显示到期提示，导入系统日历后才能由日历通知，不提供短信或关闭网页后的推送。")
    public String createTravelReminder(
            @ToolParam(description = "简短提醒标题") String title,
            @ToolParam(description = "已确认的北京时间，格式 yyyy-MM-dd'T'HH:mm:ss") String eventTime,
            @ToolParam(description = "提前分钟数，默认30，0表示准时", required = false) Integer minutesBefore) {
        var item = travelPlanningService.reminder(UserContextHolder.getUserId(), title, eventTime, minutesBefore);
        return "提醒已保存，编号：" + item.id() + "，事件时间：" + item.eventAt() + "，提醒时间：" + item.remindAt()
                + "（北京时间）。[导入日历](/api/travel/reminders/" + item.id() + "/calendar)；[统一管理](/travel)。网页关闭时不推送，导入后由系统日历提醒。";
    }

    @Tool(description = "列出当前登录用户的衣食住行查询记录与日历提醒，最多最近200项。")
    public String listTravelPlans() {
        return JSON.toJSONString(travelPlanningService.list(UserContextHolder.getUserId()));
    }

    @Tool(description = "取消当前用户的旅行提醒或移除查询记录。须使用查询工具返回的真实ID；已导入到手机日历的事件需要用户自行删除。")
    public String cancelTravelPlan(@ToolParam(description = "当前用户记录的真实ID") String id) {
        travelPlanningService.cancel(UserContextHolder.getUserId(), id);
        return "记录已取消；如已导入系统日历，请同时在日历中删除该事件。";
    }

    @Tool(description = "查询目的地穿衣、行李和当地出行准备资料并保存。天气需另调getWeather；远期天气不能据当前天气推断。")
    public String searchTravelClothing(@ToolParam(description = "目的地城市") String city,
            @ToolParam(description = "出行日期 yyyy-MM-dd") String date,
            @ToolParam(description = "沿用用户已表达的穿衣风格、怕冷怕热、活动与装备需求；未知时先主动询问，不用模型默认偏好代填", required = false) String preferences) {
        return travelPlanningService.essentials(UserContextHolder.getUserId(), "CLOTHING", city, date, preferences);
    }

    @Tool(description = "查询目的地当地美食、餐厅与营业信息并保存；结合用户预算、过敏及饮食禁忌，不能保证网页价格或营业状态实时准确。")
    public String searchTravelFood(@ToolParam(description = "目的地城市或区域") String city,
            @ToolParam(description = "用餐日期 yyyy-MM-dd") String date,
            @ToolParam(description = "用户已确认的预算、口味、过敏与忌口；没提过忌口不等于无忌口，先主动询问", required = false) String preferences) {
        return travelPlanningService.essentials(UserContextHolder.getUserId(), "FOOD", city, date, preferences);
    }

    @Tool(description = "订票辅助：TRAIN通过万象数据查询15天内铁路各席别余票快照，不提供票价；已配置飞猪Key时FLIGHT走官方接口，ATTRACTION请用queryFliggyOffers；未配置时才提供网页资料。返回来源、查询时间及预订入口，保存查询条件。必须保留缓存说明，失败不等于无票，不得补造票价或班次。没有下单接口，不能声称已购票、出票、锁票或付款。先确认出发地、目的地、日期和票种。")
    public String searchTravelTickets(@ToolParam(description = "TRAIN火车、FLIGHT航班、ATTRACTION景区") String type,
            @ToolParam(description = "出发地，景区票可留空", required = false) String origin,
            @ToolParam(description = "目的地或景区名称") String destination,
            @ToolParam(description = "出行日期 yyyy-MM-dd") String date,
            @ToolParam(description = "人数、预算、班次偏好等", required = false) String preferences) {
        if (flyai != null && flyai.configured() && "FLIGHT".equals(type)) {
            JSONObject result = flyai.query(UserContextHolder.getUserId(), "FLIGHT", JSONObject.of("origin", origin, "destination", destination, "depDate", date));
            result.put("unappliedPreferences", preferences);
            return saveFlyaiResult("TRANSPORT", origin + " → " + destination + " · " + date, result).toJSONString();
        }
        if (flyai != null && flyai.configured() && "ATTRACTION".equals(type)) {
            return "请调用queryFliggyOffers，kind=ATTRACTION，argumentsJson填写cityName（城市中文全称）和keyword（具体景点名），获取具体商品跳转链接。";
        }
        return travelPlanningService.tickets(UserContextHolder.getUserId(), type, origin, destination, date, preferences);
    }

    @Tool(description = "订房辅助：已配置飞猪Key时查询官方酒店报价及具体detailUrl，细筛价格或附近景点优先用queryFliggyOffers；否则仅网页资料。先确认城市、入住与退房日期、人数、预算；没有房量或下单接口，不能声称已订房、锁房或付款。")
    public String searchTravelHotels(@ToolParam(description = "目的地或住宿区域") String city,
            @ToolParam(description = "入住日期 yyyy-MM-dd") String checkIn,
            @ToolParam(description = "退房日期 yyyy-MM-dd") String checkOut,
            @ToolParam(description = "人数，默认1", required = false) Integer guests,
            @ToolParam(description = "用户已确认的每晚预算、房型、位置或无障碍需求；未知时先问最关键的偏好", required = false) String preferences) {
        if (flyai != null && flyai.configured()) {
            JSONObject result = flyai.query(UserContextHolder.getUserId(), "HOTEL", JSONObject.of("destName", city, "checkInDate", checkIn, "checkOutDate", checkOut));
            result.put("requestedGuests", guests);
            result.put("unappliedPreferences", preferences);
            return saveFlyaiResult("STAY", city + " · " + checkIn, result).toJSONString();
        }
        return travelPlanningService.hotels(UserContextHolder.getUserId(), city, checkIn, checkOut, guests, preferences);
    }

    @Tool(description = "飞猪官方结构化机票/酒店/景点搜索，优先于网页搜索，直接返回产品报价和原始bookingUrl。kind须为FLIGHT/HOTEL/ATTRACTION。"
            + "argumentsJson：FLIGHT必填origin,destination（城市或机场中文名）,depDate(yyyy-MM-dd)，可选seatClassName、transportNo、depHourStart/depHourEnd(0—23整数)、maxPrice。"
            + "HOTEL必填destName（目的地）,checkInDate,checkOutDate，可选poiName（附近景点）、keyWords、hotelBedTypes、hotelStars、maxPrice、sort(price_asc/rate_desc/distance_asc等)。"
            + "ATTRACTION必填cityName（城市中文全称）、keyword（景点名）；该接口不支持日期、票种或人数预选。"
            + "金额人民币；没有价格字段就明确未知，不补旧价格。bookingUrl须原样给用户，不能换成首页或编造商品编号。人数不是该接口参数，不能把显示价当多人总价。失败不代表售罄，不创建订单或支付。")
    public JSONObject queryFliggyOffers(@ToolParam(description = "FLIGHT/HOTEL/ATTRACTION") String kind,
            @ToolParam(description = "按上述字段填写JSON对象；未知条件不代填，禁止加入接口不支持的字段") String argumentsJson) {
        JSONObject arguments = JSONObject.parseObject(argumentsJson);
        JSONObject result = flyai.query(UserContextHolder.getUserId(), kind, arguments);
        String title = kind + " · " + (arguments == null ? "查询" : arguments.getOrDefault("destination", arguments.getOrDefault("destName", arguments.getOrDefault("keyword", "旅行查询"))));
        return saveFlyaiResult(kind.equals("HOTEL") ? "STAY" : "TRANSPORT", title, result);
    }

    private JSONObject saveFlyaiResult(String category, String title, JSONObject result) {
        if ("OK".equals(result.getString("status"))) {
            try {
                var item = travelPlanningService.saveInfo(UserContextHolder.getUserId(), category,
                        title.substring(0, Math.min(title.length(), 200)), result.toJSONString());
                result.put("savedRecordId", item.id());
            } catch (RuntimeException error) {
                LoggerFactory.getLogger(TravelTools.class).warn("飞猪查询记录保存失败：category={}", category, error);
                result.put("saveStatus", "NOT_SAVED");
            }
        }
        return result;
    }
}
