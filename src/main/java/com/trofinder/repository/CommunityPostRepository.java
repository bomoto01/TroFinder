package com.trofinder.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.trofinder.entity.CommunityPost;
import com.trofinder.enums.PostStatus;
import com.trofinder.enums.PostType;

@Repository
public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    @Query("""
            SELECT p FROM CommunityPost p
            JOIN FETCH p.author a
            LEFT JOIN FETCH p.reportedUser ru
            WHERE p.status <> com.trofinder.enums.PostStatus.HIDDEN
              AND (:postType IS NULL OR p.postType = :postType)
              AND (:keyword IS NULL OR :keyword = '' OR
                   LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
                   LOWER(p.content) LIKE LOWER(CONCAT('%', :keyword, '%')) OR
                   LOWER(COALESCE(p.areaLocation, '')) LIKE LOWER(CONCAT('%', :keyword, '%')))
            ORDER BY p.createdAt DESC
            """)
    List<CommunityPost> searchPosts(@Param("postType") PostType postType, @Param("keyword") String keyword);

    List<CommunityPost> findByAuthorIdAndStatusNotOrderByCreatedAtDesc(Long authorId, PostStatus status);

    @Query("""
            SELECT p FROM CommunityPost p
            JOIN FETCH p.author a
            LEFT JOIN FETCH p.reportedUser ru
            ORDER BY p.createdAt DESC
            """)
    List<CommunityPost> findAllForAdmin();
}
