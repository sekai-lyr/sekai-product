package com.sekai.sekai_form.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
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

/**
 * Calls an OpenAI-compatible /audio/speech endpoint and returns WAV bytes.
 * Configuration comes from TTS_API_URL / TTS_API_KEY, optionally overridden through
 * the agent.tts.* properties.
 */
@Service
public class OpenAiCompatibleTtsService implements TtsService {
    private final ObjectMapper mapper;
    private final RestTemplate restTemplate;
    private final String apiUrl;
    private final String apiKey;
    private final String model;
    private final String voice;

    public OpenAiCompatibleTtsService(ObjectMapper mapper,
                                      @Value("${agent.tts.api-url:}") String apiUrl,
                                      @Value("${agent.tts.api-key:}") String apiKey,
                                      @Value("${agent.tts.model:tts-1}") String model,
                                      @Value("${agent.tts.voice:alloy}") String voice) {
        this.mapper = mapper;
        this.apiUrl = apiUrl == null ? "" : apiUrl.trim();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model == null || model.isBlank() ? "tts-1" : model.trim();
        this.voice = voice == null || voice.isBlank() ? "alloy" : voice.trim();
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(90));
        this.restTemplate = new RestTemplate(factory);
    }

    @Override
    public byte[] synthesize(String text) throws Exception {
        if (apiUrl.isBlank() || apiKey.isBlank()) {
            throw new UnavailableException("语音输出服务未配置");
        }
        if (text == null || text.isBlank()) throw new IllegalArgumentException("语音文本不能为空");
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.put("input", text);
        body.put("voice", voice);
        body.put("response_format", "wav");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        ResponseEntity<byte[]> response = restTemplate.exchange(
                endpoint(apiUrl), HttpMethod.POST, new HttpEntity<>(mapper.writeValueAsString(body), headers), byte[].class);
        byte[] data = response.getBody();
        if (data == null || data.length == 0) throw new IllegalStateException("语音输出没有返回内容");
        return data;
    }

    static String endpoint(String base) {
        String value = base == null ? "" : base.trim();
        while (value.endsWith("/")) value = value.substring(0, value.length() - 1);
        return value.endsWith("/audio/speech") ? value : value + "/audio/speech";
    }
}
