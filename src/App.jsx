import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

const LS_KEYS = {
  contacts: "ws_contacts",
  primaryId: "ws_primary_contact_id",
};

export default function App() {
  const [contacts, setContacts] = useState(() => {
    const saved = localStorage.getItem(LS_KEYS.contacts);
    return saved ? JSON.parse(saved) : [];
  });
  const [primaryId, setPrimaryId] = useState(() => {
    const saved = localStorage.getItem(LS_KEYS.primaryId);
    return saved ? JSON.parse(saved) : null;
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [coords, setCoords] = useState(null); // {lat, lng, source: "browser" | "mock"}
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState("");

  useEffect(() => {
    localStorage.setItem(LS_KEYS.contacts, JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.primaryId, JSON.stringify(primaryId));
  }, [primaryId]);

  useEffect(() => {
    // Try to get real location once on load; fall back to mock
    getLocation();
    // eslint-disable-next-line
  }, []);

  const addContact = () => {
    if (!name.trim() || !phone.trim()) return;
    const id = Date.now();
    const newList = [{ id, name: name.trim(), phone: phone.trim() }, ...contacts];
    setContacts(newList);
    if (!primaryId) setPrimaryId(id);
    setName("");
    setPhone("");
  };

  const deleteContact = (id) => {
    const newList = contacts.filter((c) => c.id !== id);
    setContacts(newList);
    if (primaryId === id) setPrimaryId(newList[0]?.id ?? null);
  };

  const primaryContact = useMemo(
    () => contacts.find((c) => c.id === primaryId) || null,
    [contacts, primaryId]
  );

  function getLocation(mockIfNeeded = true) {
    setLocLoading(true);
    setLocError("");
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            source: "browser",
          });
          setLocLoading(false);
        },
        () => {
          if (mockIfNeeded) {
            // Mock a location (e.g., Marina Beach, Chennai)
            setCoords({ lat: 13.05, lng: 80.2824, source: "mock" });
            setLocLoading(false);
          } else {
            setLocError("Unable to get location.");
            setLocLoading(false);
          }
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
      );
    } else {
      if (mockIfNeeded) {
        setCoords({ lat: 13.05, lng: 80.2824, source: "mock" });
      } else {
        setLocError("Geolocation not supported.");
      }
      setLocLoading(false);
    }
  }

  const mapsLink = coords
    ? `https://maps.google.com/?q=${coords.lat},${coords.lng}`
    : "";

  const alertMessage = `🚨 SOS: I need help. My location: ${mapsLink || "Not available"}`;

  const handleSOS = async () => {
    // Haptic feedback if supported
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);

    // Copy alert text
    try {
      await navigator.clipboard.writeText(alertMessage);
    } catch (_) {
      /* ignore */
    }

    // Try to open SMS to primary contact (mobile browsers)
    if (primaryContact) {
      const smsBody = encodeURIComponent(alertMessage);
      const smsHref = `sms:${primaryContact.phone}?&body=${smsBody}`;
      window.location.href = smsHref;
    } else {
      alert("No primary contact set. Please add a contact and set as primary.");
    }
  };

  return (
    <div className="wrap">
      <header className="header">
        <h1>Women Safety Alert (Web)</h1>
        <p className="sub">
          Frontend-only demo • SOS, emergency contacts, and mock location sharing
        </p>
      </header>

      <section className="card">
        <h2>Current Location</h2>
        <div className="loc">
          {locLoading ? (
            <span>Fetching location…</span>
          ) : coords ? (
            <>
              <div>
                <div>
                  <b>Lat:</b> {coords.lat.toFixed(5)}
                </div>
                <div>
                  <b>Lng:</b> {coords.lng.toFixed(5)}
                </div>
                <div className="badge">
                  {coords.source === "browser" ? "from device" : "mock"}
                </div>
              </div>
              <a
                className="btn ghost"
                href={mapsLink}
                target="_blank"
                rel="noreferrer"
              >
                Open in Maps
              </a>
            </>
          ) : (
            <span>No location yet.</span>
          )}
        </div>
        <div className="row gap">
          <button className="btn" onClick={() => getLocation(false)}>
            Refresh
          </button>
          <button className="btn outline" onClick={() => getLocation(true)}>
            Use Mock
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Emergency Contacts</h2>

        <div className="row">
          <input
            className="input"
            placeholder="Name (e.g., Mom)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            className="input"
            placeholder="Phone (e.g., 9876543210)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <button className="btn" onClick={addContact}>
            Add
          </button>
        </div>

        {contacts.length === 0 ? (
          <p className="muted">
            No contacts yet. Add at least one and set as primary.
          </p>
        ) : (
          <ul className="list">
            {contacts.map((c) => (
              <li key={c.id} className="row item">
                <div className="info">
                  <div className="name">{c.name}</div>
                  <div className="phone">
                    <a href={`tel:${c.phone}`}>{c.phone}</a>
                  </div>
                  {primaryId === c.id && (
                    <span className="badge primary">Primary</span>
                  )}
                </div>
                <div className="row gap">
                  <a className="btn ghost" href={`tel:${c.phone}`}>
                    Call
                  </a>
                  <a
                    className="btn ghost"
                    href={`sms:${c.phone}?&body=${encodeURIComponent(
                      alertMessage
                    )}`}
                  >
                    SMS
                  </a>
                  <button
                    className="btn outline"
                    onClick={() => setPrimaryId(c.id)}
                  >
                    Set Primary
                  </button>
                  <button
                    className="btn danger"
                    onClick={() => deleteContact(c.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card highlight">
        <h2>SOS</h2>
        <p className="muted">
          Sends an SMS draft (mobile) to your primary contact with your
          current/mock location. The message is also copied to your clipboard.
        </p>
        <button className="sos" onClick={handleSOS}>
          SOS
        </button>
        <textarea className="msg" readOnly value={alertMessage} />
      </section>

      <footer className="footer">
        <small>
          Tip: Test on a phone for call/SMS links. This is a demo; no server is
          used.
        </small>
      </footer>
    </div>
  );
}
