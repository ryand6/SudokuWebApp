package com.github.ryand6.sudokuweb.domain.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, Long> {

    boolean existsByUsername(String username);

    @Query(
            value = """
                    SELECT user
                    FROM UserEntity user
                    JOIN user.userOAuthProviderEntities providers
                    WHERE providers.provider = :provider
                    AND providers.providerId = :providerId
                    """
    )
    Optional<UserEntity> findByProviderAndProviderId(@Param("provider") String provider, @Param("providerId") String providerId);

    Optional<UserEntity> findByRecoveryEmailHash(String recoveryEmailHash);

}
