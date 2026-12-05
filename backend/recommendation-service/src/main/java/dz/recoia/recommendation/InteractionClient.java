package dz.recoia.recommendation;

import dz.recoia.grpc.interaction.InteractionServiceGrpc;
import dz.recoia.grpc.interaction.UserInteractionsRequest;
import io.grpc.StatusRuntimeException;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import net.devh.boot.grpc.client.inject.GrpcClient;
import org.springframework.stereotype.Component;

@Component
public class InteractionClient {
    public record History(Map<Long, Integer> ratings, Set<Long> favorites, Set<Long> consulted) {}

    @GrpcClient("interaction")
    private InteractionServiceGrpc.InteractionServiceBlockingStub stub;

    public History history(long userId) {
        try {
            var r = stub.withDeadlineAfter(3, TimeUnit.SECONDS)
                    .getUserInteractions(UserInteractionsRequest.newBuilder().setUserId(userId).build());
            Map<Long, Integer> ratings = new LinkedHashMap<>();
            r.getRatingsList().forEach(e -> ratings.put(e.getBookId(), e.getStars()));
            return new History(ratings, new LinkedHashSet<>(r.getFavoriteBookIdsList()),
                    new LinkedHashSet<>(r.getConsultedBookIdsList()));
        } catch (StatusRuntimeException e) {
            throw new UpstreamException("interaction-service indisponible", e);
        }
    }
}
