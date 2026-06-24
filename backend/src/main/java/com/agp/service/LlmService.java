package com.agp.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Shared Anthropic Messages API client.
 *
 * Returns null when no key is configured — every caller falls back to the
 * deterministic simulation in that case, so the app runs fully offline for
 * demos without a key.
 *
 * To go live: set ANTHROPIC_API_KEY as an environment variable before
 * starting the backend and change llm.provider to "anthropic" in
 * application.yml (or set it via -Dllm.provider=anthropic on the JVM).
 */
@Service
public class LlmService {

    @Value("${llm.provider:simulated}")
    private String provider;

    @Value("${llm.anthropic-api-key:}")
    private String anthropicApiKey;

    @Value("${llm.model:claude-haiku-4-5-20251001}")
    private String model;

    private static final String ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    public LlmService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(8_000);
        factory.setReadTimeout(30_000);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean isLive() {
        return "anthropic".equalsIgnoreCase(provider)
                && anthropicApiKey != null
                && !anthropicApiKey.isBlank();
    }

    /**
     * Call the Anthropic Messages API with a system + user prompt.
     * Returns a parsed Map of the JSON the model responded with,
     * or null on any failure (caller should fall back to simulation).
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> call(String systemPrompt, String userMessage) {
        if (!isLive()) return null;

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("x-api-key", anthropicApiKey);
            headers.set("anthropic-version", "2023-06-01");

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("max_tokens", 1024);
            body.put("system", systemPrompt);
            body.put("messages", List.of(Map.of("role", "user", "content", userMessage)));

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

            ResponseEntity<Map> response = restTemplate.exchange(
                    ANTHROPIC_URL, HttpMethod.POST, entity, Map.class);

            List<Map<String, Object>> content =
                    (List<Map<String, Object>>) response.getBody().get("content");
            String text = (String) content.get(0).get("text");

            return objectMapper.readValue(extractJson(text), Map.class);

        } catch (Exception e) {
            System.err.println("[LlmService] API call failed (" + e.getClass().getSimpleName()
                    + "): " + e.getMessage() + " — falling back to simulation");
            return null;
        }
    }

    /** Strip markdown fences that models sometimes add even when told not to. */
    private String extractJson(String text) {
        if (text == null) return "{}";
        String t = text.trim();
        if (t.startsWith("```")) {
            t = t.replaceFirst("```(json)?\\s*", "").trim();
            int fence = t.lastIndexOf("```");
            if (fence >= 0) t = t.substring(0, fence).trim();
        }
        return t;
    }
}
