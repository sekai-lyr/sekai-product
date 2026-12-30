package com.sekai.picture.service.impl;

import com.sekai.picture.dataobject.SekaiPictureCategoryDO;
import com.sekai.picture.mapper.SekaiPictureCategoryMapper;
import com.sekai.picture.model.Category;
import com.sekai.picture.model.Result;
import com.sekai.picture.service.CategoryService;
import jakarta.annotation.Resource;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryServiceImpl implements CategoryService {

    @Resource
    private SekaiPictureCategoryMapper categoryMapper;

    @Override
    @Transactional
    public Result<Category> create(Category category) {
        if (category == null || trimToNull(category.getName()) == null) {
            return Result.fail("分类名称不能为空");
        }
        category.setName(category.getName().trim());
        if (category.getName().length() > 64) {
            return Result.fail("分类名称最多 64 个字符");
        }
        if (category.getDescription() != null && category.getDescription().length() > 255) {
            return Result.fail("分类描述最多 255 个字符");
        }
        try {
            categoryMapper.insert(new SekaiPictureCategoryDO(category));
        } catch (DuplicateKeyException e) {
            return Result.fail("该分类名称已存在，请换一个名字");
        }
        return Result.ok(category, "分类创建成功");
    }

    @Override
    public List<Category> listByUserId(Long userId) {
        return categoryMapper.listByUserId(userId).stream()
                .map(SekaiPictureCategoryDO::convertToCategory)
                .toList();
    }

    @Override
    public int countByUserId(Long userId) {
        return categoryMapper.countByUserId(userId);
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
