package com.agp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.yaml.snakeyaml.Yaml;

import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Loads the client-specific governance-config.yaml at application startup.
 *
 * Per Section 9.3 of the spec: "All governance logic is data-driven via a
 * YAML config file... The same plugin binary serves HDFC Bank, Pfizer India,
 * and Reliance Retail with entirely different behavior."
 *
 * Swap governance-config.yaml on disk/classpath and restart to re-point this
 * same codebase at a different client's rules — no recompilation needed.
 */
@Configuration
public class GovernanceConfig {

    @Value("${governance.config-path}")
    private String configPath;

    private final ResourceLoader resourceLoader;

    public GovernanceConfig(ResourceLoader resourceLoader) {
        this.resourceLoader = resourceLoader;
    }

    @Bean("governanceConfigData")
    @SuppressWarnings("unchecked")
    public Map<String, Object> governanceConfig() throws Exception {
        Resource resource = resourceLoader.getResource(configPath);
        try (InputStream in = resource.getInputStream()) {
            Yaml yaml = new Yaml();
            Map<String, Object> loaded = yaml.load(in);
            return loaded != null ? loaded : new LinkedHashMap<>();
        }
    }
}
