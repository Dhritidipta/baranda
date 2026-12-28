package in.dhritidipta.baranda;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.time.LocalDate;

/** "Did it" on the widget or the reminder. */
public final class DoneReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String id = intent.getStringExtra(Intents.EXTRA_ID);
        if (id == null) return;
        new GardenStore(context).markDone(id, LocalDate.now());
        ThirstyWidget.refreshAll(context);
        Reminder.refresh(context);
    }
}
