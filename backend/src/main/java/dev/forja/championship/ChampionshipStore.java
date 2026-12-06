package dev.forja.championship;
import java.util.List;

public interface ChampionshipStore {
    record Best(String challenge,int steps) {}
    record Standing(String handle,int solved,int totalSteps) {}
    List<Best> bests(String owner);
    boolean visible(String owner);
    void setVisible(String owner,boolean visible);
    boolean recordBest(String owner,String challenge,int steps);
    List<Standing> top();
}
