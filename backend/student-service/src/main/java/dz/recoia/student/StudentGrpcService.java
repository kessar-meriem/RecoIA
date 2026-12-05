package dz.recoia.student;

import dz.recoia.grpc.student.GetProfileRequest;
import dz.recoia.grpc.student.ProfileReply;
import dz.recoia.grpc.student.StudentProfileServiceGrpc;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import java.util.TreeSet;
import net.devh.boot.grpc.server.service.GrpcService;

@GrpcService
public class StudentGrpcService extends StudentProfileServiceGrpc.StudentProfileServiceImplBase {
    private final StudentProfileRepository repo;

    public StudentGrpcService(StudentProfileRepository repo) { this.repo = repo; }

    @Override
    public void getProfile(GetProfileRequest req, StreamObserver<ProfileReply> out) {
        var profile = repo.findByUserId(req.getUserId());
        if (profile.isEmpty()) {
            out.onError(Status.NOT_FOUND.withDescription("Profil introuvable").asRuntimeException());
            return;
        }
        StudentProfile p = profile.get();
        out.onNext(ProfileReply.newBuilder()
                .setUserId(p.getUserId())
                .setFullName(p.getFullName())
                .addAllInterests(new TreeSet<>(p.getInterests()))       // ordre stable
                .setFieldOfStudy(p.getFieldOfStudy() == null ? "" : p.getFieldOfStudy())
                .setLevel(p.getLevel() == null ? "" : p.getLevel())
                .build());
        out.onCompleted();
    }
}
