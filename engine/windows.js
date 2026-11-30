


var __wm__queues__ = {};
var windowManager = {

    __hasOpenedWindow() {
        return $find(__wm__queues__, a => a.length);
    },

    __windowsCount() {
        return $count(__wm__queues__, a => a.length);
    },

    __topWindow() {
        var windows = [];
        for (var i in __wm__queues__) {
            for (var j in __wm__queues__[i]) {
                var w = __wm__queues__[i][j];
                if (w.W) windows.push(w);
            }
        }
        windows.sort((a, b) => b.W.__totalZ - a.W.__totalZ);
        return windows[0];
    },

    $(windowName, cb) {
        for (var i in __wm__queues__) {
            for (var j in __wm__queues__[i]) {
                var w = __wm__queues__[i][j];
                if (w.W && w.n == windowName) {
                    return cb ? cb(w.W) : w.W;
                }
            }
        }
    },

    __push(nameOfQueue, w) {
        var queue = __wm__queues__[nameOfQueue];
        if (!queue) queue = __wm__queues__[nameOfQueue] = [];
        queue.push(w);
        return queue.length;
    },

    __pop(w) {
        if (w.W) w.W.__removeFromParent();
        if (__wm__queues__[w.q]) {
            removeFromArray(w, __wm__queues__[w.q]);
            if (!__wm__queues__[w.q].length) {
                delete __wm__queues__[w.q];
            } else {
                if (w.q) {
                    return __wm__queues__[w.q][0];
                }
            }
        }

    },

    __closeAllWindows() {

        $each(__wm__queues__, function (queue) {
            $each(queue, function (w) {
                w.W.__close();
            });
        });

    }

};


function closeWindow(windowName) {
    return windowManager.$(windowName, function (w) { return w.__close() });
}

function __showWindow__(_window, qlen) {
    if (!_window)
        return;

    if (_window.c) _window.c();

    var wnd = _window.W = new ENode(_window.n);

    wnd.__realClose = function () {

        if (wnd.__onClose) {
            wnd.__onClose.apply(wnd, arguments);
        }

        BUS.__post(__ON_WINDOW_CLOSE, wnd);

        // pop and show next (now the first one of its queue: qlen 1, like showWindow into an empty queue)
        if (!__showWindow__(windowManager.__pop(_window), 1)) {
            if (!windowManager.__hasOpenedWindow()){
                BUS.__post(__ON_CLOSE_ALL_WINDOWS);
            }
        }

        if (wnd.__afterClose) {
            wnd.__afterClose.apply(wnd, arguments);
        }

    };

    wnd.__close = function () {

        if (wnd.__closed)
            return wnd;

        if (wnd.__minimumShowTime && wnd.__showTime + wnd.__minimumShowTime > TIME_NOW) {
            return 1;
        }

        wnd.__traverse(n => { n.__disabled = 1; });

        if (wnd.__closeAnimation) {
            wnd.__closeAnimation.apply(wnd, arguments);
        } else {
            wnd.__realClose.apply(wnd, arguments);
        }

        wnd.__closed = 1;

        wnd.__scrollable = 0;

        return wnd;
    };
 
    wnd.__z = -340 - qlen;

    wnd.__onTap = wnd.__drag = wnd.__blockScroll = 1;

    wnd.__scrollable = 1;

    wnd.__showTime = TIME_NOW;

    _window.w ? _window.w(wnd) : 0;

    if (!wnd.__parent) {
        addToScene(wnd);
    }
    
    //     wnd.__updateShadows();
    wnd.update(1);

    BUS.__post(__ON_WINDOW_SHOW, wnd);

    return wnd;

}



function showWindow(name, onShow, afterShow, params) {

    params = params || {};

    var nameOfQueue = params.__notInQueue ? 0 : (params.__queue || "__mainQueue")
        , uniqWindow = !params.__notUniq  //уникально ли это окно или может дублироваться
        , firstWindow = nameOfQueue && __wm__queues__[nameOfQueue]
        , thisTypeOfWindowExistInQueue = firstWindow ? $find(__wm__queues__[nameOfQueue], function (w) { return w.n == name && w.W }) : 0
        , _window = { w: onShow, n: name, q: nameOfQueue, c: params.__beforeCreateCb };

    if (uniqWindow && thisTypeOfWindowExistInQueue)
        return;

    var qlen = windowManager.__push(nameOfQueue, _window);

    if (firstWindow) return;
 
    var wnd = __showWindow__(_window, qlen);
    if (afterShow) {
        afterShow(wnd);
    }

    return wnd;
}


