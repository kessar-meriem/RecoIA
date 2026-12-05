package dz.recoia.recommendation;

import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

/** Endpoint /api/admin/graphql : le prefixe /api/admin/ est reserve au role ADMIN par la gateway. */
@Controller
public class DashboardGraphQlController {
    private final DashboardService service;
    public DashboardGraphQlController(DashboardService service) { this.service = service; }

    @QueryMapping
    public DashboardService.Dashboard dashboard() { return service.dashboard(); }
}
