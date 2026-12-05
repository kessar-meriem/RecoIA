package dz.recoia.recommendation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import dz.recoia.recommendation.AiClient.AiItem;
import dz.recoia.recommendation.AiClient.AiRequest;
import dz.recoia.recommendation.AiClient.AiResponse;
import dz.recoia.recommendation.InteractionClient.History;
import java.util.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class RecommendationServiceTest {
    StudentClient students = mock(StudentClient.class);
    InteractionClient interactions = mock(InteractionClient.class);
    BookClient books = mock(BookClient.class);
    AiClient ai = mock(AiClient.class);
    NotificationClient notifications = mock(NotificationClient.class);
    RecommendationRepository repo = mock(RecommendationRepository.class);
    RecommendationService service = new RecommendationService(students, interactions, books, ai, notifications, repo);

    @BeforeEach void defaults() {
        when(repo.save(any())).thenAnswer(i -> i.getArgument(0));
    }

    private Recommendation prior(long book, Recommendation.Status s) {
        Recommendation r = new Recommendation(); r.setUserId(1L); r.setBookId(book); r.setStatus(s); return r;
    }

    @Test void translatesIdsBothWaysAndPersistsRecommendations() {
        when(students.interests(1L)).thenReturn(List.of("fantasy"));
        when(interactions.history(1L)).thenReturn(new History(Map.of(10L, 5), Set.of(11L), Set.of(12L)));
        when(repo.findByUserIdOrderByScoreDesc(1L)).thenReturn(List.of());
        when(books.externalIds(anyCollection())).thenReturn(Map.of(10L, 1000L, 11L, 1100L, 12L, 1200L));
        when(ai.recommend(any())).thenReturn(new AiResponse("history",
                List.of(new AiItem(2000, "A", 0.9, "r1"), new AiItem(3000, "B", 0.5, "r2"), new AiItem(9999, "inconnu", 0.4, "r3")),
                List.of()));
        when(books.internalIds(anyCollection())).thenReturn(Map.of(2000L, 20L, 3000L, 30L));   // 9999 absent

        List<Recommendation> out = service.generate(1L, 10);

        ArgumentCaptor<AiRequest> cap = ArgumentCaptor.forClass(AiRequest.class);
        verify(ai).recommend(cap.capture());
        AiRequest sent = cap.getValue();
        assertThat(sent.interests()).containsExactly("fantasy");
        assertThat(sent.ratings()).extracting("bookId", "rating").containsExactly(org.assertj.core.groups.Tuple.tuple(1000L, 5));
        assertThat(sent.favorites()).containsExactly(1100L);
        assertThat(sent.consulted()).containsExactly(1200L);

        assertThat(out).extracting(Recommendation::getBookId).containsExactly(20L, 30L);    // livre inconnu ignore
        assertThat(out).allMatch(r -> r.getStatus() == Recommendation.Status.PENDING && r.getUserId() == 1L);
        verify(repo).deleteByUserIdAndStatus(1L, Recommendation.Status.PENDING);
        verify(notifications).send(eq(1L), eq("RECOMMENDATIONS"), any());
    }

    @Test void pastFeedbackIsSentToTheAi() {
        when(students.interests(1L)).thenReturn(List.of());
        when(interactions.history(1L)).thenReturn(new History(Map.of(), Set.of(), Set.of()));
        when(repo.findByUserIdOrderByScoreDesc(1L)).thenReturn(List.of(
                prior(20, Recommendation.Status.ACCEPTED), prior(21, Recommendation.Status.REJECTED), prior(22, Recommendation.Status.PENDING)));
        when(books.externalIds(anyCollection())).thenReturn(Map.of(20L, 2000L, 21L, 2100L, 22L, 2200L));
        when(ai.recommend(any())).thenReturn(new AiResponse("cold_start", List.of(), List.of()));
        when(books.internalIds(anyCollection())).thenReturn(Map.of());

        service.generate(1L, 5);

        ArgumentCaptor<AiRequest> cap = ArgumentCaptor.forClass(AiRequest.class);
        verify(ai).recommend(cap.capture());
        assertThat(cap.getValue().accepted()).containsExactly(2000L);
        assertThat(cap.getValue().rejected()).containsExactly(2100L);
        assertThat(cap.getValue().topN()).isEqualTo(5);
    }

    @Test void topNIsClamped() {
        when(students.interests(1L)).thenReturn(List.of());
        when(interactions.history(1L)).thenReturn(new History(Map.of(), Set.of(), Set.of()));
        when(repo.findByUserIdOrderByScoreDesc(1L)).thenReturn(List.of());
        when(books.externalIds(anyCollection())).thenReturn(Map.of());
        when(ai.recommend(any())).thenReturn(new AiResponse("cold_start", List.of(), List.of()));
        service.generate(1L, 500);
        ArgumentCaptor<AiRequest> cap = ArgumentCaptor.forClass(AiRequest.class);
        verify(ai).recommend(cap.capture());
        assertThat(cap.getValue().topN()).isEqualTo(50);
    }

    @Test void aiFailurePropagatesAndKeepsExistingPendingRecommendations() {
        when(students.interests(1L)).thenReturn(List.of());
        when(interactions.history(1L)).thenReturn(new History(Map.of(), Set.of(), Set.of()));
        when(repo.findByUserIdOrderByScoreDesc(1L)).thenReturn(List.of());
        when(books.externalIds(anyCollection())).thenReturn(Map.of());
        when(ai.recommend(any())).thenThrow(new UpstreamException("ai-service indisponible", null));
        assertThrows(UpstreamException.class, () -> service.generate(1L, 10));
        verify(repo, never()).deleteByUserIdAndStatus(any(), any());     // on ne supprime rien si l'IA a echoue
        verify(notifications, never()).send(anyLong(), any(), any());
    }
}
