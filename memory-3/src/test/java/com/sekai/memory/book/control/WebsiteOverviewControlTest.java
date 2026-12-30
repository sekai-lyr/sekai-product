package com.sekai.memory.book.control;

import com.sekai.memory.book.config.WebsiteAdminAccess;
import com.sekai.memory.book.model.Result;
import com.sekai.memory.book.model.User;
import com.sekai.memory.book.service.UserService;
import com.sekai.memory.book.service.WebsiteOverviewService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.ui.ExtendedModelMap;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.support.RedirectAttributesModelMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class WebsiteOverviewControlTest {
    @Test
    void onlyOwnerCanReadOverviewAndResponsesCannotBeCached() {
        var service = mock(WebsiteOverviewService.class);
        var control = new WebsiteOverviewControl(service, new WebsiteAdminAccess(3L));
        var session = new MockHttpSession();
        var response = new MockHttpServletResponse();
        var model = new ExtendedModelMap();
        assertEquals("redirect:/login", control.overview(session, response, model));
        assertEquals("private, no-store", response.getHeader("Cache-Control"));
        User visitor = new User();
        visitor.setId(4L);
        session.setAttribute("loginUser", visitor);
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> control.overview(session, response, model)).getStatusCode().value());
        verifyNoInteractions(service);
        visitor.setId(3L);
        assertEquals("website-overview", control.overview(session, response, model));
        verify(service).overview();
    }

    @Test
    void failedLoginIsNotTrackedAndSuccessIsTrackedExactlyOnce() {
        var users = mock(UserService.class);
        var overview = mock(WebsiteOverviewService.class);
        var control = new UserControl();
        ReflectionTestUtils.setField(control, "userService", users);
        ReflectionTestUtils.setField(control, "websiteOverviewService", overview);
        var session = new MockHttpSession();
        var result = new Result<User>();
        result.setSuccess(false);
        when(users.login("sekai", "test")).thenReturn(result);
        assertEquals("redirect:/login", control.login("sekai", "test", session, new RedirectAttributesModelMap()));
        verifyNoInteractions(overview);
        assertNull(session.getAttribute("loginUser"));
        User owner = new User();
        owner.setId(3L);
        result.setSuccess(true);
        result.setData(owner);
        assertEquals("redirect:/home", control.login("sekai", "test", session, new RedirectAttributesModelMap()));
        verify(overview).recordLogin(3L);
        assertSame(owner, session.getAttribute("loginUser"));
    }
}
