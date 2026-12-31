package in.dhritidipta.baranda;

import android.webkit.JavascriptInterface;

/** What the page can ask the phone to do. Its other half is src/ui/native.js. */
final class PageBridge {
    private final MainActivity activity;
    private final GardenStore store;

    PageBridge(MainActivity activity) {
        this.activity = activity;
        this.store = new GardenStore(activity);
    }

    @JavascriptInterface
    public String load() {
        return store.loadGarden();
    }

    @JavascriptInterface
    public void save(String garden) {
        store.saveGarden(garden);
    }

    @JavascriptInterface
    public void sync(String dueList) {
        store.saveDueList(dueList);
        Reminder.schedule(activity);
        Reminder.refresh(activity);
        ThirstyWidget.refreshAll(activity);
    }

    @JavascriptInterface
    public String takePending() {
        return store.takePending();
    }

    @JavascriptInterface
    public void setBarColors(final String top, final String bottom) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                activity.setBarColors(top, bottom);
            }
        });
    }

    @JavascriptInterface
    public void buzz() {
        activity.buzz();
    }

    @JavascriptInterface
    public void share(final String text) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                activity.startActivity(Intents.share(text));
            }
        });
    }

    @JavascriptInterface
    public void askToNotify() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                activity.askToNotify();
            }
        });
    }

    @JavascriptInterface
    public void saveBackup(final String name, final String text) {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                activity.saveBackup(name, text);
            }
        });
    }

    @JavascriptInterface
    public void openBackup() {
        activity.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                activity.openBackup();
            }
        });
    }
}
