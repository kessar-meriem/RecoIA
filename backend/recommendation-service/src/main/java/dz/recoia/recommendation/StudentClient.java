package dz.recoia.recommendation;

import dz.recoia.grpc.student.GetProfileRequest;
import dz.recoia.grpc.student.StudentProfileServiceGrpc;
import io.grpc.Status;
import io.grpc.StatusRuntimeException;
import java.util.List;
import java.util.concurrent.TimeUnit;
import net.devh.boot.grpc.client.inject.GrpcClient;
import org.springframework.stereotype.Component;

@Component
public class StudentClient {
    @GrpcClient("student")
    private StudentProfileServiceGrpc.StudentProfileServiceBlockingStub stub;

    /** Centres d'interet de l'etudiant ; liste vide s'il n'a pas encore de profil. */
    public List<String> interests(long userId) {
        try {
            return stub.withDeadlineAfter(3, TimeUnit.SECONDS)
                    .getProfile(GetProfileRequest.newBuilder().setUserId(userId).build()).getInterestsList();
        } catch (StatusRuntimeException e) {
            if (e.getStatus().getCode() == Status.Code.NOT_FOUND) return List.of();
            throw new UpstreamException("student-service indisponible", e);
        }
    }
}
