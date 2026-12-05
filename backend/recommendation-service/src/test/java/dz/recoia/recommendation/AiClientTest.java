package dz.recoia.recommendation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

import dz.recoia.recommendation.AiClient.AiRating;
import dz.recoia.recommendation.AiClient.AiRequest;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** Contrat REST avec ai-service : noms JSON snake_case identiques a ai-service/app/schemas.py. */
class AiClientTest {
    private AiClient client(MockRestServiceServer[] holder) {
        RestClient.Builder b = RestClient.builder().baseUrl("http://ai.test");
        holder[0] = MockRestServiceServer.bindTo(b).build();
        return new AiClient(b.build());
    }

    private AiRequest request() {
        return new AiRequest(List.of("fantasy"), List.of(new AiRating(2767052, 5)), List.of(), List.of(), List.of(), List.of(), 10);
    }

    @Test void sendsSnakeCaseBodyAndParsesResponse() {
        MockRestServiceServer[] h = new MockRestServiceServer[1];
        AiClient c = client(h);
        h[0].expect(requestTo("http://ai.test/recommend"))
            .andExpect(jsonPath("$.top_n").value(10))
            .andExpect(jsonPath("$.ratings[0].book_id").value(2767052))
            .andExpect(jsonPath("$.ratings[0].rating").value(5))
            .andRespond(withSuccess("""
                {"strategy":"history","weights":{"content":0.45},"ignored_book_ids":[1],
                 "recommendations":[{"book_id":6148028,"title":"Catching Fire","authors":"S. Collins","score":0.8,
                   "components":{"content":1,"embedding":0.9,"popularity":0.7,"penalty":0},"reason":"Similaire"}]}
                """, MediaType.APPLICATION_JSON));
        var r = c.recommend(request());
        assertThat(r.strategy()).isEqualTo("history");
        assertThat(r.recommendations().get(0).bookId()).isEqualTo(6148028L);
        assertThat(r.recommendations().get(0).score()).isEqualTo(0.8);
        assertThat(r.ignoredBookIds()).containsExactly(1L);
        h[0].verify();
    }

    @Test void serviceUnavailableBecomesUpstreamException() {
        MockRestServiceServer[] h = new MockRestServiceServer[1];
        AiClient c = client(h);
        h[0].expect(requestTo("http://ai.test/recommend")).andRespond(withServiceUnavailable());
        assertThrows(UpstreamException.class, () -> c.recommend(request()));
    }
}
