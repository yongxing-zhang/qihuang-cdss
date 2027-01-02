package com.qihuang.management.auth.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qihuang.entities.user.SysUser;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface SysUserMapper extends BaseMapper<SysUser> {
}
