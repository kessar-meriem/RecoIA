package dz.recoia.interaction;

import dz.recoia.grpc.interaction.InteractionServiceGrpc;
import dz.recoia.grpc.interaction.RatingEntry;
import dz.recoia.grpc.interaction.UserInteractionsReply;
import dz.recoia.grpc.interaction.UserInteractionsRequest;
import io.grpc.stub.StreamObserver;
import java.util.LinkedHashSet;
import net.devh.boot.grpc.server.service.GrpcService;

@GrpcService
public class InteractionGrpcService extends InteractionServiceGrpc.InteractionServiceImplBase {
    private final RatingRepository ratings;
    private final FavoriteRepository favorites;
    private final ConsultationRepository consultations;

    public InteractionGrpcService(RatingRepository r, FavoriteRepository f, ConsultationRepository c) {
        this.ratings = r; this.favorites = f; this.consultations = c;
    }

    @Override
    public void getUserInteractions(UserInteractionsRequest req, StreamObserver<UserInteractionsReply> out) {
        long uid = req.getUserId();
        UserInteractionsReply.Builder b = UserInteractionsReply.newBuilder();
        ratings.findByUserId(uid).forEach(r ->
                b.addRatings(RatingEntry.newBuilder().setBookId(r.getBookId()).setStars(r.getStars())));
        favorites.findByUserIdOrderByCreatedAtDesc(uid).forEach(f -> b.addFavoriteBookIds(f.getBookId()));
        new LinkedHashSet<>(consultations.findByUserId(uid).stream().map(Consultation::getBookId).toList())
                .forEach(b::addConsultedBookIds);
        out.onNext(b.build());
        out.onCompleted();
    }
}
