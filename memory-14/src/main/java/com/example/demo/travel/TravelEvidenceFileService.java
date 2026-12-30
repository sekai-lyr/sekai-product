package com.example.demo.travel;

import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.multipart.MultipartFile;
import javax.imageio.ImageIO;
import java.nio.file.*;
import java.io.*;
import java.util.*;

/** 现场照片独立保存，通过带登录校验的接口读取，不使用公开静态资源链接。 */
@Service
public class TravelEvidenceFileService {
    private final JdbcTemplate jdbc;
    private final Path root;
    @Autowired public TravelEvidenceFileService(JdbcTemplate jdbc){this(jdbc,Path.of("data","field-evidence"));}
    TravelEvidenceFileService(JdbcTemplate jdbc,Path root){this.jdbc=jdbc;this.root=root.toAbsolutePath().normalize();}
    public Map<String,String> upload(String owner,MultipartFile file)throws IOException{
        TravelPlanningService.requireOwner(owner);
        if(file==null||file.isEmpty()||file.getSize()>8*1024*1024)throw new IllegalArgumentException("照片须为1字节至8MB的PNG或JPEG");
        byte[] bytes=file.getBytes();
        try(var stream=ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))){
            var readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext())throw new IllegalArgumentException("无法解析照片");
            var reader=readers.next();
            try{
                reader.setInput(stream);
                String format=reader.getFormatName();
                if(!Set.of("png","JPEG","jpeg","PNG").contains(format)|| (long)reader.getWidth(0)*reader.getHeight(0)>20000000)
                    throw new IllegalArgumentException("只支持不超过2000万像素的PNG/JPEG");
                var picture=reader.read(0);String id=UUID.randomUUID().toString();
                Files.createDirectories(root);ImageIO.write(picture,"png",root.resolve(id+".png").toFile());
                jdbc.update("INSERT INTO travel_evidence_file(id,owner_name,created_at) VALUES(?,?,?)",id,owner,TravelCaseStore.now());
                return Map.of("id",id,"url","/api/travel/lab/photos/"+id);
            }finally{reader.dispose();}
        }
    }
    public void requireOwner(String owner,String id){
        TravelPlanningService.requireOwner(owner);
        if(id==null||!id.matches("[0-9a-f-]{36}")||jdbc.queryForObject(
                "SELECT COUNT(*) FROM travel_evidence_file WHERE id=? AND owner_name=?",Integer.class,id,owner)!=1)
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"照片不存在或无权访问");
    }
    public java.time.LocalDateTime uploadedAt(String owner,String id){
        requireOwner(owner,id);return jdbc.queryForObject("SELECT created_at FROM travel_evidence_file WHERE id=? AND owner_name=?",
                java.time.LocalDateTime.class,id,owner);
    }
    public byte[] read(String owner,String id)throws IOException{
        requireOwner(owner,id);return Files.readAllBytes(root.resolve(id+".png"));
    }
}
