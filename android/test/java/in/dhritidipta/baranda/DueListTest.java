package in.dhritidipta.baranda;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class DueListTest {
    static final LocalDate TODAY = LocalDate.of(2026, 12, 29);

    static String item(String id, String name, int rhythm, LocalDate due) {
        return String.format(
                "{\"id\":\"%s\",\"name\":\"%s\",\"rhythm\":%d,\"last\":null,\"due\":\"%s\"}",
                id, name, rhythm, due);
    }

    static String list(boolean on, int hour, String... items) {
        return "{\"reminder\":{\"on\":" + on + ",\"hour\":" + hour + "},\"items\":["
                + String.join(",", items) + "]}";
    }

    private static String ids(List<DueList.Item> items) {
        return items.stream().map(i -> i.id).collect(Collectors.joining(" "));
    }

    @Test
    public void putsTheMostOverdueForItsOwnRhythmFirst() {
        DueList list = DueList.parse(list(true, 9,
                item("later", "Later", 5, TODAY.plusDays(9)),
                item("soon", "Soon", 5, TODAY.plusDays(1)),
                item("yearly", "Yearly", 365, TODAY.minusDays(5)),
                item("daily", "Daily", 2, TODAY.minusDays(3)),
                item("today", "Today", 9, TODAY)));
        assertEquals("daily yearly today soon later", ids(list.inOrder(TODAY)));
        assertEquals("daily yearly today", ids(list.thirsty(TODAY)));
    }

    @Test
    public void tickingOffMovesTheDueDateOneRhythmOn() throws Exception {
        DueList before = DueList.parse(list(true, 21, item("a", "A", 7, TODAY.minusDays(2))));
        DueList after = DueList.parse(before.withDone("a", TODAY).toJson());
        assertEquals(TODAY.plusDays(7), after.items.get(0).due);
        assertTrue(after.reminderOn);
        assertEquals(21, after.reminderHour);
    }

    @Test
    public void treatsABrokenListAsEmpty() {
        for (String text : new String[] {"", "{", "[]", "{\"items\":[{}]}",
                list(true, 9, item("a", "A", 1, TODAY).replace("2026-12", "2026-13"))}) {
            DueList list = DueList.parse(text);
            assertTrue(text, list.items.isEmpty());
            assertFalse(text, list.reminderOn);
        }
    }
}
