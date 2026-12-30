package com.sekai.sekai_form.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sekai.sekai_form.agent.AgentAttachment;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * Calls an OpenAI-compatible /audio/transcriptions endpoint (for example Whisper).
 * Configuration comes from ASR_API_URL / ASR_API_KEY, optionally overridden through
 * the agent.asr.* properties.
 */
@Service
public class OpenAiCompatibleAsrService implements AsrService {
    private final ObjectMapper mapper;
    private final RestTemplate restTemplate;
    private final String apiUrl;
    private final String apiKey;
    private final String model;

    public OpenAiCompatibleAsrService(ObjectMapper mapper,
                                      @Value("${agent.asr.api-url:}") String apiUrl,
                                      @Value("${agent.asr.api-key:}") String apiKey,
                                      @Value("${agent.asr.model:whisper-1}") String model) {
        this.mapper = mapper;
        this.apiUrl = apiUrl == null ? "" : apiUrl.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? "whisper-1" : model.trim();
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(90));
        this.restTemplate = new RestTemplate(factory);
    }

    @Override
    public String transcribe(AgentAttachment audio) throws Exception {
        if (apiUrl.isBlank() || apiKey.isBlank()) {
            throw new UnavailableException("语音转写服务未配置");
        }
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("model", model);
        form.add("file", new ByteArrayResource(audio.getContent()) {
            @Override public String getFilename() {
                String name = audio.getName();
                return name == null || name.isBlank() ? "audio.wav" : name;
            }
        });
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        headers.setBearerAuth(apiKey);
        ResponseEntity<String> response = restTemplate.postForEntity(
                endpoint(apiUrl), new HttpEntity<>(form, headers), String.class);
        if (response.getBody() == null || response.getBody().isBlank()) {
            throw new IllegalStateException("语音转写没有返回内容");
        }
        JsonNode body = mapper.readTree(response.getBody());
        String text = body.path("text").asText("").trim();
        if (text.isBlank()) throw new IllegalStateException("语音转写没有返回内容");
        return text;
    }

    static String endpoint(String base) {
        String value = base == null ? "" : base.trim();
        while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
        return value.endsWith("/audio/transcriptions") ? value : value + "/audio/transcriptions";
    }
}
