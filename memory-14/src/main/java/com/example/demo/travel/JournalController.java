package com.example.demo.travel;

import com.example.demo.web.Result;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

/** 旅行日记：列表、详情、保存、删除，以及每日文案草稿。 */
@RestController
@RequestMapping("/api/travel/journals")
public class JournalController {

    private final JournalService journals;

    public JournalController(JournalService journals) {
        this.journals = journals;
    }

    @GetMapping
    public Result<List<Map<String, Object>>> list(HttpSession session) {
        return journals.list(owner(session));
    }

    @GetMapping("/{id}")
    public Result<Map<String, Object>> detail(@PathVariable Long id, HttpSession session) {
        return journals.detail(id, owner(session));
    }

    @PostMapping
    public Result<Map<String, Object>> save(@RequestBody Map<String, Object> body, HttpSession session) {
        return journals.save(body, owner(session));
    }

    @PutMapping("/{id}")
    public Result<Map<String, Object>> update(@PathVariable Long id,
                                              @RequestBody Map<String, Object> body,
                                              HttpSession session) {
        body.put("id", id);
        return journals.save(body, owner(session));
    }

    @DeleteMapping("/{id}")
    public Result<String> delete(@PathVariable Long id, HttpSession session) {
        return journals.delete(id, owner(session));
    }

    /** 生成每日文案；大模型不可用时返回模板文案，前端据 ai 字段提示。 */
    @PostMapping("/draft")
    public Result<Map<String, Object>> draft(@RequestBody Map<String, Object> body, HttpSession session) {
        owner(session);
        return journals.draft(body);
    }

    private String owner(HttpSession session) {
        Object user = session.getAttribute("user");
        if (user == null || user.toString().isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
        }
        return user.toString();
    }
}
