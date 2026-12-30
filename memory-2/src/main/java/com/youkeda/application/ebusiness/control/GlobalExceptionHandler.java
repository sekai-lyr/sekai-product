package com.youkeda.application.ebusiness.control;

import com.youkeda.application.ebusiness.model.Result;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(Exception.class)
    public Result<?> handleException(Exception e) {
        LOGGER.error("请求处理失败", e);
        Result<?> result = new Result<>();
        result.setSuccess(false);
        result.setCode("500");
        // 不在响应中暴露堆栈或内部细节，详细原因记录在服务端日志
        result.setMessage("系统繁忙，请稍后重试");
        return result;
    }
}
