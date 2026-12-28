package in.dhritidipta.baranda;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.res.Resources;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

/** One notification a day, at the hour the person chose, if anything is thirsty. */
final class Reminder {
    private static final String CHANNEL = "daily";
    private static final int NOTIFICATION_ID = 1;

    private Reminder() {}

    static void schedule(Context context) {
        DueList list = new GardenStore(context).loadDueList();
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(context, 0,
                new Intent(context, ReminderReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (!list.reminderOn) {
            alarms.cancel(alarm);
            return;
        }
        // Inexact on purpose: a nudge can be some minutes late, and needs no extra permission.
        long at = next(ZonedDateTime.now(ZoneId.systemDefault()), list.reminderHour)
                .toInstant().toEpochMilli();
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
    }

    static ZonedDateTime next(ZonedDateTime now, int hour) {
        ZonedDateTime today = now.toLocalDate().atTime(hour, 0).atZone(now.getZone());
        return today.isAfter(now)
                ? today : now.toLocalDate().plusDays(1).atTime(hour, 0).atZone(now.getZone());
    }

    static void show(Context context) {
        DueList list = new GardenStore(context).loadDueList();
        List<DueList.Item> thirsty = list.thirsty(LocalDate.now());
        if (!list.reminderOn || thirsty.isEmpty()) {
            hide(context);
            return;
        }
        manager(context).createNotificationChannel(channel(context));
        manager(context).notify(NOTIFICATION_ID, build(context, thirsty, LocalDate.now()));
    }

    /** After something is ticked off, shows what is left, but only if the reminder is still up. */
    static void refresh(Context context) {
        if (manager(context).getActiveNotifications().length > 0) show(context);
    }

    static void hide(Context context) {
        manager(context).cancel(NOTIFICATION_ID);
    }

    private static Notification build(
            Context context, List<DueList.Item> thirsty, LocalDate today) {
        Resources res = context.getResources();
        DueList.Item first = thirsty.get(0);
        Notification.Builder builder = new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_nudge)
                .setColor(context.getColor(R.color.leaf))
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .addAction(new Notification.Action.Builder(null,
                        context.getString(R.string.did_it_named, first.name),
                        Intents.markDone(context, first.id)).build());
        if (thirsty.size() == 1) {
            return builder.setContentTitle(context.getString(R.string.one_thirsty, first.name))
                    .setContentText(Words.due(res, first.daysLeft(today)))
                    .setContentIntent(Intents.openPlant(context, first.id))
                    .build();
        }
        Notification.InboxStyle lines = new Notification.InboxStyle();
        StringBuilder names = new StringBuilder();
        for (DueList.Item item : thirsty) {
            lines.addLine(context.getString(
                    R.string.line, item.name, Words.due(res, item.daysLeft(today))));
            names.append(names.length() == 0 ? "" : ", ").append(item.name);
        }
        return builder.setContentTitle(res.getQuantityString(
                        R.plurals.many_thirsty, thirsty.size(), thirsty.size()))
                .setContentText(names)
                .setStyle(lines)
                .setContentIntent(Intents.openApp(context))
                .build();
    }

    private static NotificationChannel channel(Context context) {
        NotificationChannel channel = new NotificationChannel(CHANNEL,
                context.getString(R.string.channel_name), NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription(context.getString(R.string.channel_about));
        return channel;
    }

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }
}
