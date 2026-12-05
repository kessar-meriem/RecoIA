package dz.recoia.recommendation;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Un service dont depend la generation est indisponible : 503 cote client. */
public class UpstreamException extends ResponseStatusException {
    public UpstreamException(String message, Throwable cause) {
        super(HttpStatus.SERVICE_UNAVAILABLE, message, cause);
    }
}
