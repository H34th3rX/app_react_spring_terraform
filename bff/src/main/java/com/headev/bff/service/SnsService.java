package com.headev.bff.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.PublishRequest;
import software.amazon.awssdk.services.sns.model.PublishResponse;
import software.amazon.awssdk.services.sns.model.SnsException;

@Service
@Slf4j
public class SnsService {

    @Value("${aws.region:us-east-1}")
    private String awsRegion;

    @Value("${aws.sns.topic.arn:}")
    private String snsTopicArn;

    private SnsClient getSnsClient() {
        return SnsClient.builder()
                .region(Region.of(awsRegion))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build();
    }

    public String publishEmailMessage(String message) {
        log.info("📤 Publicando mensaje en SNS Topic: {}", snsTopicArn);
        log.info("📝 Mensaje: {}", message);

        try (SnsClient snsClient = getSnsClient()) {
            PublishRequest request = PublishRequest.builder()
                    .topicArn(snsTopicArn)
                    .message(message)
                    .build();

            PublishResponse response = snsClient.publish(request);
            log.info("✅ Mensaje publicado exitosamente. MessageId: {}", response.messageId());
            
            return response.messageId();
            
        } catch (SnsException e) {
            log.error("❌ Error al publicar en SNS: {}", e.awsErrorDetails().errorMessage(), e);
            throw new RuntimeException("Error al publicar mensaje en SNS: " + e.getMessage());
        }
    }
}