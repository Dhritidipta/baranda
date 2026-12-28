package in.dhritidipta.baranda;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** When each plant is next due, as worked out by the page. */
final class DueList {
    static final class Item {
        final String id;
        final String name;
        final int rhythm;
        final LocalDate due;

        Item(String id, String name, int rhythm, LocalDate due) {
            this.id = id;
            this.name = name;
            this.rhythm = rhythm;
            this.due = due;
        }

        /** Days until due; zero today, negative when late. */
        int daysLeft(LocalDate today) {
            return (int) ChronoUnit.DAYS.between(today, due);
        }
    }

    final boolean reminderOn;
    final int reminderHour;
    final List<Item> items;

    private DueList(boolean reminderOn, int reminderHour, List<Item> items) {
        this.reminderOn = reminderOn;
        this.reminderHour = reminderHour;
        this.items = items;
    }

    /** An unreadable list counts as empty: the page writes a fresh one when it opens. */
    static DueList parse(String text) {
        List<Item> items = new ArrayList<>();
        try {
            JSONObject root = new JSONObject(text);
            JSONArray array = root.optJSONArray("items");
            for (int i = 0; array != null && i < array.length(); i++) {
                JSONObject raw = array.getJSONObject(i);
                items.add(new Item(raw.getString("id"), raw.getString("name"),
                        Math.max(1, raw.getInt("rhythm")), LocalDate.parse(raw.getString("due"))));
            }
            JSONObject reminder = root.optJSONObject("reminder");
            boolean on = reminder != null && reminder.optBoolean("on");
            int hour = reminder == null ? 9 : reminder.optInt("hour", 9);
            return new DueList(on, Math.floorMod(hour, 24), items);
        } catch (JSONException | DateTimeParseException e) {
            return new DueList(false, 9, new ArrayList<Item>());
        }
    }

    String toJson() throws JSONException {
        JSONArray array = new JSONArray();
        for (Item item : items) {
            array.put(new JSONObject().put("id", item.id).put("name", item.name)
                    .put("rhythm", item.rhythm).put("due", item.due.toString()));
        }
        return new JSONObject()
                .put("reminder", new JSONObject().put("on", reminderOn).put("hour", reminderHour))
                .put("items", array).toString();
    }

    DueList withDone(String id, LocalDate day) {
        List<Item> changed = new ArrayList<>();
        for (Item item : items) {
            changed.add(item.id.equals(id)
                    ? new Item(id, item.name, item.rhythm, day.plusDays(item.rhythm)) : item);
        }
        return new DueList(reminderOn, reminderHour, changed);
    }

    /** Late ones first, the most overdue for their own rhythm at the top, then what comes next. */
    List<Item> inOrder(final LocalDate today) {
        List<Item> sorted = new ArrayList<>(items);
        Collections.sort(sorted, new Comparator<Item>() {
            @Override
            public int compare(Item a, Item b) {
                int left = a.daysLeft(today);
                int right = b.daysLeft(today);
                if (left <= 0 && right <= 0) {
                    return Double.compare((double) left / a.rhythm, (double) right / b.rhythm);
                }
                return Integer.compare(left, right);
            }
        });
        return sorted;
    }

    List<Item> thirsty(LocalDate today) {
        List<Item> thirsty = new ArrayList<>();
        for (Item item : inOrder(today)) {
            if (item.daysLeft(today) <= 0) thirsty.add(item);
        }
        return thirsty;
    }
}
