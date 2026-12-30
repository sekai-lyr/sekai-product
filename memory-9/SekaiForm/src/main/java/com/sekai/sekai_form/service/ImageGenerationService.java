package com.sekai.sekai_form.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sekai.sekai_form.agent.AgentAttachment;
import com.sekai.sekai_form.dataobject.Live2DChatConfigDO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

@Service
public class ImageGenerationService implements ImageGenerationGateway {
    private final ObjectMapper mapper;
    private final RestTemplate restTemplate;
    private final long pollIntervalMs;
    private final long timeoutMs;

    public ImageGenerationService(ObjectMapper mapper,
                                  @Value("${agent.image.poll-interval-ms:1500}") long pollIntervalMs,
                                  @Value("${agent.image.timeout-ms:60000}") long timeoutMs) {
        this.mapper = mapper;
        this.pollIntervalMs = Math.max(200, pollIntervalMs);
        this.timeoutMs = Math.max(5_000, timeoutMs);
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(45));
        this.restTemplate = new RestTemplate(factory);
    }

    @Override public String generate(Live2DChatConfigDO config, String prompt) { return submit(config, prompt, null); }
    @Override public String edit(Live2DChatConfigDO config, String prompt, AgentAttachment source) { return submit(config, prompt, source); }

    private String submit(Live2DChatConfigDO config, String prompt, AgentAttachment source) {
        if (config == null || blank(config.getApiKey())) throw new IllegalStateException("图片服务未配置");
        String base = normalizeBase(firstNonBlank(config.getImageApiUrl(), config.getApiUrl()));
        if (base.isBlank()) throw new IllegalStateException("图片服务未配置");
        String model = firstNonBlank(config.getImageModelName(), "dall-e-3");
        String value = blank(prompt) ? "Live2D 角色插画" : prompt;
        try {
            if (isDashScope(base, model)) return dashScope(base, model, value, source, config.getApiKey());
            if (source != null) throw new IllegalStateException("当前图片服务不支持图片编辑，请配置 DashScope 图片服务");
            return openAiImage(base, model, value, config.getApiKey());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("图片任务已停止", ex);
        } catch (IllegalStateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new IllegalStateException("图片服务请求失败", ex);
        }
    }

    private String dashScope(String base, String model, String prompt, AgentAttachment source, String apiKey)
            throws Exception {
        ObjectNode input = mapper.createObjectNode();
        input.put("prompt", prompt);
        if (source != null) {
            ArrayNode refs = mapper.createArrayNode();
            refs.add("data:" + source.getMediaType() + ";base64," + Base64.getEncoder().encodeToString(source.getContent()));
            input.set("ref_images", refs);
        }
        ObjectNode parameters = mapper.createObjectNode();
        parameters.put("size", "1024*1024");
        parameters.put("n", 1);
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.set("input", input);
        body.set("parameters", parameters);
        HttpHeaders headers = jsonHeaders(apiKey);
        headers.set("X-DashScope-Async", "enable");
        ResponseEntity<String> created = restTemplate.exchange(
                base + "/api/v1/services/aigc/text2image/image-synthesis", HttpMethod.POST,
                new HttpEntity<>(mapper.writeValueAsString(body), headers), String.class);
        String taskId = read(created.getBody()).path("output").path("task_id").asText("");
        if (taskId.isBlank()) throw new IllegalStateException("图片任务未创建");
        long deadline = System.currentTimeMillis() + timeoutMs;
        while (System.currentTimeMillis() < deadline) {
            TimeUnit.MILLISECONDS.sleep(pollIntervalMs);
            ResponseEntity<String> statusResponse = restTemplate.exchange(
                    base + "/api/v1/tasks/" + taskId, HttpMethod.GET, new HttpEntity<>(headers), String.class);
            JsonNode output = read(statusResponse.getBody()).path("output");
            String status = output.path("task_status").asText("");
            if ("SUCCEEDED".equalsIgnoreCase(status)) {
                String url = output.path("results").path(0).path("url").asText("");
                if (!url.isBlank()) return url;
                throw new IllegalStateException("图片结果为空");
            }
            if ("FAILED".equalsIgnoreCase(status)) throw new IllegalStateException("图片任务失败");
        }
        throw new IllegalStateException("图片任务超时");
    }

    private String openAiImage(String base, String model, String prompt, String apiKey) throws Exception {
        String endpoint = base.endsWith("/images/generations") ? base : base + "/images/generations";
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.put("prompt", prompt);
        body.put("n", 1);
        body.put("size", "1024x1024");
        ResponseEntity<String> response = restTemplate.exchange(
                endpoint, HttpMethod.POST,
                new HttpEntity<>(mapper.writeValueAsString(body), jsonHeaders(apiKey)), String.class);
        JsonNode root = read(response.getBody());
        if (!root.path("error").isMissingNode()) throw new IllegalStateException("图片服务返回错误");
        JsonNode item = root.path("data").path(0);
        String url = item.path("url").asText("");
        if (!url.isBlank()) return url;
        String b64 = item.path("b64_json").asText("");
        if (!b64.isBlank()) return "data:image/png;base64," + b64;
        throw new IllegalStateException("图片结果为空");
    }

    private JsonNode read(String value) throws Exception {
        if (value == null || value.isBlank()) throw new IllegalStateException("图片服务没有返回内容");
        return mapper.readTree(value);
    }

    private static HttpHeaders jsonHeaders(String apiKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        return headers;
    }

    private static boolean isDashScope(String base, String model) {
        return base.toLowerCase().contains("dashscope.aliyuncs.com")
                || (model != null && model.toLowerCase().startsWith("wanx"));
    }

    static String normalizeBase(String value) {
        String base = value == null ? "" : value.trim();
        while (base.endsWith("/")) base = base.substring(0, base.length() - 1);
        if (base.endsWith("/chat/completions")) base = base.substring(0, base.length() - "/chat/completions".length());
        if (base.endsWith("/api/v1/services/aigc/text2image/image-synthesis")) {
            base = base.substring(0, base.length() - "/api/v1/services/aigc/text2image/image-synthesis".length());
        }
        if (base.endsWith("/compatible-mode/v1")) base = base.substring(0, base.length() - "/compatible-mode/v1".length());
        else if (base.endsWith("/compatible-mode")) base = base.substring(0, base.length() - "/compatible-mode".length());
        return base;
    }

    private static String firstNonBlank(String... values) {
        if (values != null) {
            for (String value : values) if (value != null && !value.isBlank()) return value.trim();
        }
        return "";
    }

    private static boolean blank(String value) { return value == null || value.isBlank(); }
}
