package dz.recoia.interaction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dz.recoia.grpc.interaction.InteractionServiceGrpc;
import dz.recoia.grpc.interaction.UserInteractionsRequest;
import io.grpc.ManagedChannel;
import io.grpc.Server;
import io.grpc.inprocess.InProcessChannelBuilder;
import io.grpc.inprocess.InProcessServerBuilder;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class InteractionGrpcServiceTest {
    RatingRepository ratings = mock(RatingRepository.class);
    FavoriteRepository favorites = mock(FavoriteRepository.class);
    ConsultationRepository consultations = mock(ConsultationRepository.class);
    Server server; ManagedChannel channel;
    InteractionServiceGrpc.InteractionServiceBlockingStub stub;

    @BeforeEach void start() throws Exception {
        String name = InProcessServerBuilder.generateName();
        server = InProcessServerBuilder.forName(name).directExecutor()
                .addService(new InteractionGrpcService(ratings, favorites, consultations)).build().start();
        channel = InProcessChannelBuilder.forName(name).directExecutor().build();
        stub = InteractionServiceGrpc.newBlockingStub(channel);
    }
    @AfterEach void stop() { channel.shutdownNow(); server.shutdownNow(); }

    private Rating rating(long book, int stars) { Rating r = new Rating(); r.setUserId(1L); r.setBookId(book); r.setStars(stars); return r; }
    private Favorite fav(long book) { Favorite f = new Favorite(); f.setBookId(book); return f; }
    private Consultation consult(long book) { Consultation c = new Consultation(); c.setBookId(book); return c; }

    @Test void returnsRatingsFavoritesAndDistinctConsultations() {
        when(ratings.findByUserId(1L)).thenReturn(List.of(rating(10, 5), rating(11, 2)));
        when(favorites.findByUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(fav(10)));
        when(consultations.findByUserId(1L)).thenReturn(List.of(consult(10), consult(12), consult(12)));
        var reply = stub.getUserInteractions(UserInteractionsRequest.newBuilder().setUserId(1).build());
        assertThat(reply.getRatingsList()).extracting("bookId", "stars").containsExactly(
                org.assertj.core.groups.Tuple.tuple(10L, 5), org.assertj.core.groups.Tuple.tuple(11L, 2));
        assertThat(reply.getFavoriteBookIdsList()).containsExactly(10L);
        assertThat(reply.getConsultedBookIdsList()).containsExactly(10L, 12L);
    }

    @Test void userWithoutHistoryGetsEmptyReply() {
        when(ratings.findByUserId(2L)).thenReturn(List.of());
        when(favorites.findByUserIdOrderByCreatedAtDesc(2L)).thenReturn(List.of());
        when(consultations.findByUserId(2L)).thenReturn(List.of());
        var reply = stub.getUserInteractions(UserInteractionsRequest.newBuilder().setUserId(2).build());
        assertThat(reply.getRatingsCount()).isZero();
    }
}
