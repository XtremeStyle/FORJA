package dev.forja.academy;
import java.util.List;
public interface CompletionStore { List<String> list(String owner); boolean record(String owner,String challengeId); }
