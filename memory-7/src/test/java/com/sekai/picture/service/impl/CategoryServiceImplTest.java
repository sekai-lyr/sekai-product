package com.sekai.picture.service.impl;

import com.sekai.picture.dataobject.SekaiPictureCategoryDO;
import com.sekai.picture.mapper.SekaiPictureCategoryMapper;
import com.sekai.picture.model.Category;
import com.sekai.picture.model.Result;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DuplicateKeyException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CategoryServiceImplTest {

    @Mock
    private SekaiPictureCategoryMapper categoryMapper;

    @InjectMocks
    private CategoryServiceImpl service;

    @Test
    void blankNameIsRejectedWithoutTouchingDatabase() {
        Result<Category> result = service.create(new Category());

        assertFalse(result.isSuccess());
        verifyNoInteractions(categoryMapper);
    }

    @Test
    void duplicateNameReturnsFriendlyMessageInsteadOfCrashing() {
        Category category = new Category();
        category.setName("Healing Daily");
        when(categoryMapper.insert(any())).thenThrow(new DuplicateKeyException("duplicate"));

        Result<Category> result = service.create(category);

        assertFalse(result.isSuccess());
        assertTrue(result.getMessage().contains("已存在"));
    }

    @Test
    void successfulCreateTrimsName() {
        Category category = new Category();
        category.setName("  My Favorites  ");
        when(categoryMapper.insert(any(SekaiPictureCategoryDO.class))).thenReturn(1);

        Result<Category> result = service.create(category);

        assertTrue(result.isSuccess());
        assertEquals("My Favorites", category.getName());
    }

    @Test
    void overlongNameIsRejected() {
        Category category = new Category();
        category.setName("x".repeat(65));

        Result<Category> result = service.create(category);

        assertFalse(result.isSuccess());
        verifyNoInteractions(categoryMapper);
    }
}
