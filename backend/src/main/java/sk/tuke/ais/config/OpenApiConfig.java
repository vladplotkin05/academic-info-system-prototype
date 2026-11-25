package sk.tuke.ais.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "AIS TUKE API",
                version = "0.1.0",
                description = "Akademický informačný systém TUKE — OpenAPI špecifikácia REST endpointov"
        )
)
public class OpenApiConfig {
}
