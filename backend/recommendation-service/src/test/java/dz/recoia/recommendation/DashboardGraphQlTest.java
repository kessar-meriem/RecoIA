package dz.recoia.recommendation;

import static org.mockito.Mockito.when;

import dz.recoia.recommendation.DashboardService.BookCount;
import dz.recoia.recommendation.DashboardService.DayCount;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.graphql.GraphQlTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.graphql.test.tester.GraphQlTester;

@GraphQlTest(DashboardGraphQlController.class)
class DashboardGraphQlTest {
    @Autowired GraphQlTester tester;
    @MockBean DashboardService service;

    @Test void dashboardQueryReturnsAllRequestedFields() {
        when(service.dashboard()).thenReturn(new DashboardService.Dashboard(30, 9274, 4, 12, 3,
                List.of(new BookCount(1, "Dune", 25)), List.of(new BookCount(2, "Emma", 7)),
                List.of(new DayCount("2026-11-20", 6))));
        tester.document("""
                { dashboard { totalStudents totalBooks pending accepted rejected
                    topConsulted { bookId title count } topRecommended { title count }
                    activityByDay { day recommendations } } }""")
            .execute()
            .path("dashboard.totalStudents").entity(Integer.class).isEqualTo(30)
            .path("dashboard.accepted").entity(Integer.class).isEqualTo(12)
            .path("dashboard.topConsulted[0].title").entity(String.class).isEqualTo("Dune")
            .path("dashboard.activityByDay[0].recommendations").entity(Integer.class).isEqualTo(6);
    }

    @Test void unknownFieldIsRejectedByTheSchema() {
        tester.document("{ dashboard { champInexistant } }").execute().errors().expect(e -> true);
    }
}
