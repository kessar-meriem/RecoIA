package dz.recoia.student;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import dz.recoia.grpc.student.GetProfileRequest;
import dz.recoia.grpc.student.StudentProfileServiceGrpc;
import io.grpc.ManagedChannel;
import io.grpc.Server;
import io.grpc.Status;
import io.grpc.StatusRuntimeException;
import io.grpc.inprocess.InProcessChannelBuilder;
import io.grpc.inprocess.InProcessServerBuilder;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Test client <-> serveur reels (transport gRPC en memoire), sans mock du stub. */
class StudentGrpcServiceTest {
    StudentProfileRepository repo = mock(StudentProfileRepository.class);
    Server server;
    ManagedChannel channel;
    StudentProfileServiceGrpc.StudentProfileServiceBlockingStub stub;

    @BeforeEach void start() throws Exception {
        String name = InProcessServerBuilder.generateName();
        server = InProcessServerBuilder.forName(name).directExecutor().addService(new StudentGrpcService(repo)).build().start();
        channel = InProcessChannelBuilder.forName(name).directExecutor().build();
        stub = StudentProfileServiceGrpc.newBlockingStub(channel);
    }

    @AfterEach void stop() { channel.shutdownNow(); server.shutdownNow(); }

    @Test void returnsProfileWithSortedInterests() {
        StudentProfile p = new StudentProfile();
        p.setUserId(5L); p.setFullName("Meryem"); p.setInterests(Set.of("fantasy", "classics"));
        when(repo.findByUserId(5L)).thenReturn(Optional.of(p));
        var reply = stub.getProfile(GetProfileRequest.newBuilder().setUserId(5).build());
        assertEquals("Meryem", reply.getFullName());
        assertThat(reply.getInterestsList()).containsExactly("classics", "fantasy");
    }

    @Test void unknownStudentGivesNotFound() {
        when(repo.findByUserId(9L)).thenReturn(Optional.empty());
        StatusRuntimeException e = assertThrows(StatusRuntimeException.class,
                () -> stub.getProfile(GetProfileRequest.newBuilder().setUserId(9).build()));
        assertEquals(Status.Code.NOT_FOUND, e.getStatus().getCode());
    }
}
