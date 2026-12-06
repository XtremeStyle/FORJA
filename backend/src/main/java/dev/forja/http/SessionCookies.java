package dev.forja.http;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.Cookie;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.time.Duration;
import dev.forja.auth.AuthService;

@Component
public class SessionCookies {
    private final boolean secure;
    public SessionCookies(@Value("${forja.cookie-secure:true}") boolean secure){this.secure=secure;}
    public String name(){return secure?"__Host-forja_session":"forja_session";}
    public String read(HttpServletRequest request){Cookie[] cookies=request.getCookies();if(cookies!=null)for(Cookie c:cookies)if(name().equals(c.getName()))return c.getValue();return null;}
    public ResponseCookie issue(String token){return build(token,AuthService.SESSION_SECONDS);}
    public ResponseCookie clear(){return build("",0);}
    private ResponseCookie build(String token,long seconds){return ResponseCookie.from(name(),token).httpOnly(true).secure(secure).sameSite("Lax").path("/").maxAge(Duration.ofSeconds(seconds)).build();}
}
