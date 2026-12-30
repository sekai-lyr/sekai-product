package com.sekai.picture.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CsrfFilterTest {

    private final CsrfFilter filter = new CsrfFilter();

    @Test
    void safeRequestGeneratesAndExposesToken() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/login");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        Object token = request.getSession(false).getAttribute(CsrfFilter.SESSION_ATTRIBUTE);
        assertNotNull(token);
        assertEquals(token, request.getAttribute(CsrfFilter.REQUEST_ATTRIBUTE));
        assertEquals(200, response.getStatus());
    }

    @Test
    void mutatingRequestWithoutTokenIsForbidden() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CsrfFilter.SESSION_ATTRIBUTE, "expected");

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/favorite/1");
        request.setSession(session);
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(403, response.getStatus());
    }

    @Test
    void parameterTokenIsAccepted() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CsrfFilter.SESSION_ATTRIBUTE, "expected");

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/favorite/1");
        request.setSession(session);
        request.addParameter(CsrfFilter.PARAMETER, "expected");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(200, response.getStatus());
    }

    @Test
    void headerTokenIsAccepted() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CsrfFilter.SESSION_ATTRIBUTE, "expected");

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/wallpapers/upload");
        request.setSession(session);
        request.addHeader(CsrfFilter.HEADER, "expected");
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(200, response.getStatus());
    }

    @Test
    void apiRejectionReturnsJson() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CsrfFilter.SESSION_ATTRIBUTE, "expected");

        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/wallpapers/upload");
        request.setSession(session);
        MockHttpServletResponse response = new MockHttpServletResponse();

        filter.doFilter(request, response, new MockFilterChain());

        assertEquals(403, response.getStatus());
        assertTrue(response.getContentType().startsWith("application/json"));
        assertTrue(response.getContentAsString().contains("isSuccess"));
    }
}
