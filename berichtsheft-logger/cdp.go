package main

import (
	"encoding/json"
	"errors"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

// cdp: минимальный клиент DevTools-протокола браузера.
type cdp struct {
	ws      *websocket.Conn
	wmu, mu sync.Mutex
	id      int
	wait    map[int]chan message
	events  chan message
	closed  chan struct{}
}

type message struct {
	ID      int             `json:"id,omitempty"`
	Session string          `json:"sessionId,omitempty"`
	Method  string          `json:"method,omitempty"`
	Params  json.RawMessage `json:"params,omitempty"`
	Result  json.RawMessage `json:"result,omitempty"`
	Error   *struct {
		Message string `json:"message"`
	} `json:"error,omitempty"`
}

func dial(u string) (*cdp, error) {
	d := websocket.Dialer{HandshakeTimeout: 10 * time.Second, ReadBufferSize: 1 << 16}
	ws, _, err := d.Dial(u, nil)
	if err != nil {
		return nil, err
	}
	c := &cdp{ws: ws, wait: map[int]chan message{}, events: make(chan message, 20000), closed: make(chan struct{})}
	go func() {
		defer close(c.closed)
		for {
			var m message
			if err := ws.ReadJSON(&m); err != nil {
				return
			}
			if m.ID != 0 {
				c.mu.Lock()
				ch := c.wait[m.ID]
				delete(c.wait, m.ID)
				c.mu.Unlock()
				if ch != nil {
					ch <- m
				}
			} else {
				c.events <- m
			}
		}
	}()
	return c, nil
}

func (c *cdp) call(session, method string, params any) (json.RawMessage, error) {
	ch := make(chan message, 1)
	c.mu.Lock()
	c.id++
	id := c.id
	c.wait[id] = ch
	c.mu.Unlock()
	req := map[string]any{"id": id, "method": method}
	if params != nil {
		req["params"] = params
	}
	if session != "" {
		req["sessionId"] = session
	}
	c.wmu.Lock()
	err := c.ws.WriteJSON(req)
	c.wmu.Unlock()
	if err != nil {
		return nil, err
	}
	select {
	case m := <-ch:
		if m.Error != nil {
			return nil, errors.New(method + ": " + m.Error.Message)
		}
		return m.Result, nil
	case <-c.closed:
		return nil, errors.New("браузер закрыт")
	case <-time.After(15 * time.Second):
		return nil, errors.New(method + ": нет ответа")
	}
}
