package com.example.demo.travel;

import com.alibaba.fastjson2.JSON;
import com.alibaba.fastjson2.JSONObject;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.time.*;
import java.util.*;

/** 三种旅行工作流共用的账号隔离记录，版本号防止覆盖并发修改。 */
@Service
@RequiredArgsConstructor
public class TravelCaseStore {
    private final JdbcTemplate jdbc;
    public record Case(String id,String owner,String kind,String title,JSONObject data,int revision) {}
    private static final Set<String> KINDS=Set.of("ACCESS_NEED","ACCESS_EVIDENCE","BARRIER","RESEARCH","GROUP","AREA_OBSERVATION");
    @PostConstruct void initialize(){
        new ResourceDatabasePopulator(new ClassPathResource("db/travel_lab.sql")).execute(Objects.requireNonNull(jdbc.getDataSource()));
    }
    public Case create(String owner,String kind,String title,JSONObject data){
        TravelPlanningService.requireOwner(owner);
        if(!KINDS.contains(kind))throw new IllegalArgumentException("项目类型无效");
        text(title,"标题",200);String id=UUID.randomUUID().toString();var now=now();
        jdbc.update("INSERT INTO travel_case(id,owner_name,kind,title,payload,revision,created_at,updated_at) VALUES(?,?,?,?,?,0,?,?)",
                id,owner,kind,title,encode(data),now,now);
        return new Case(id,owner,kind,title,data,0);
    }
    public Case get(String owner,String id,String kind){
        TravelPlanningService.requireOwner(owner);
        Case value=internal(id);
        if(!value.owner().equals(owner)||kind!=null&&!kind.equals(value.kind()))throw missing();
        return value;
    }
    Case internal(String id){
        if(id==null||id.isBlank())throw missing();
        return jdbc.query("SELECT * FROM travel_case WHERE id=?", (rs,row)->new Case(rs.getString("id"),
                rs.getString("owner_name"),rs.getString("kind"),rs.getString("title"),
                JSON.parseObject(rs.getString("payload")),rs.getInt("revision")),id).stream().findFirst().orElseThrow(TravelCaseStore::missing);
    }
    public List<Case> list(String owner,String kind){return records(owner,kind,true);}
    List<Case> all(String owner,String kind){return records(owner,kind,false);}
    private List<Case> records(String owner,String kind,boolean limited){
        TravelPlanningService.requireOwner(owner);
        if(kind!=null&&!KINDS.contains(kind))throw new IllegalArgumentException("项目类型无效");
        return jdbc.query("SELECT * FROM travel_case WHERE owner_name=? AND (? IS NULL OR kind=?) ORDER BY updated_at DESC"+(limited?" LIMIT 100":""),
                (rs,row)->new Case(rs.getString("id"),owner,rs.getString("kind"),rs.getString("title"),
                        JSON.parseObject(rs.getString("payload")),rs.getInt("revision")),owner,kind,kind);
    }
    Case update(Case item,JSONObject data){
        if(jdbc.update("UPDATE travel_case SET payload=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?",
                encode(data),now(),item.id(),item.revision())!=1)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"记录已变化，请重新读取后操作");
        return new Case(item.id(),item.owner(),item.kind(),item.title(),data,item.revision()+1);
    }
    static void text(String text,String label,int max){
        if(text==null||text.isBlank()||text.length()>max)throw new IllegalArgumentException(label+"为空或过长");
    }
    static LocalDateTime time(String value,String label){
        text(value,label,40);return LocalDateTime.parse(value);
    }
    static void link(String source){
        if(source==null||source.length()>1500||!(source.startsWith("https://")||source.startsWith("http://")||source.startsWith("USER:")))
            throw new IllegalArgumentException("来源须为网页链接或USER:用户提供的说明");
    }
    private static String encode(JSONObject data){
        if(data==null||data.toJSONString().length()>100000)throw new IllegalArgumentException("项目正文为空或超过100000字");
        return data.toJSONString();
    }
    static LocalDateTime now(){return LocalDateTime.now(ZoneId.of("Asia/Shanghai"));}
    private static ResponseStatusException missing(){return new ResponseStatusException(HttpStatus.NOT_FOUND,"记录不存在或无权访问");}
}
