import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const ProfileContext = createContext();

const DEFAULT_NOTIFICATIONS = { email: true, sms: false, push: true };
const DEFAULT_CONTACTS = ["Emergency Helpline - 112"];

export function ProfileProvider({ children }) {
  const { user } = useAuth();
  const userId = user ? user.id || user.email : "guest";
  const profileKey = `unicare_profile_${userId}`;
  const familyKey = `unicare_family_${userId}`;
  const contactsKey = `unicare_contacts_${userId}`;
  const notifKey = `unicare_notifications_${userId}`;

  const [profile, setProfileState] = useState({
    name: user?.name || "User",
    email: user?.email || "",
    phone: "",
    dob: "",
    gender: "",
  });
  const [family, setFamilyState] = useState([]);
  const [contacts, setContactsState] = useState(DEFAULT_CONTACTS);
  const [notifications, setNotificationsState] = useState(DEFAULT_NOTIFICATIONS);
  const [prevUserId, setPrevUserId] = useState(null);

  if (userId !== prevUserId) {
    setPrevUserId(userId);
    if (!user) {
      setProfileState({ name: "User", email: "", phone: "", dob: "", gender: "" });
      setFamilyState([]);
      setContactsState(DEFAULT_CONTACTS);
      setNotificationsState(DEFAULT_NOTIFICATIONS);
    } else {
      const saved = localStorage.getItem(profileKey);
      let initialData = {
        name: user.name || "User",
        email: user.email || "",
        phone: "",
        dob: "",
        gender: "",
      };

      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          initialData = {
            ...initialData,
            ...parsed,
            name:
              (parsed.name && parsed.name !== "Chandrika Sharma") ||
              user.email === "chandrika@example.com"
                ? parsed.name
                : user.name || "User",
            email: user.email || parsed.email || "",
          };
        } catch (e) {
          console.error(e);
        }
      }
      setProfileState(initialData);

      const savedFamily = localStorage.getItem(familyKey);
      if (savedFamily) {
        try {
          const parsed = JSON.parse(savedFamily);
          setFamilyState(
            Array.isArray(parsed)
              ? parsed.filter((m) => typeof m !== "string" || (!m.includes("Rohan Sharma") && !m.includes("Aarav Sharma")))
              : []
          );
        } catch {
          setFamilyState([]);
        }
      } else {
        setFamilyState([]);
      }

      const savedContacts = localStorage.getItem(contactsKey);
      if (savedContacts) {
        try {
          const parsed = JSON.parse(savedContacts);
          setContactsState(Array.isArray(parsed) ? parsed : DEFAULT_CONTACTS);
        } catch {
          setContactsState(DEFAULT_CONTACTS);
        }
      } else {
        setContactsState(DEFAULT_CONTACTS);
      }

      const savedNotif = localStorage.getItem(notifKey);
      if (savedNotif) {
        try {
          setNotificationsState(JSON.parse(savedNotif));
        } catch {
          setNotificationsState(DEFAULT_NOTIFICATIONS);
        }
      } else {
        setNotificationsState(DEFAULT_NOTIFICATIONS);
      }
    }
  }

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    const fetchProfile = async () => {
      try {
        const res = await api.get("/profile");
        if (!cancelled && res.data) {
          setProfileState((prev) => ({
            ...prev,
            ...res.data,
            name: user.name || res.data.name || prev.name,
            email: user.email || res.data.email || prev.email,
          }));
          if (Array.isArray(res.data.family) && res.data.family.length > 0) {
            setFamilyState(res.data.family);
          }
          if (Array.isArray(res.data.contacts) && res.data.contacts.length > 0) {
            setContactsState(res.data.contacts);
          }
          if (res.data.notifications) {
            setNotificationsState((prev) => ({ ...prev, ...res.data.notifications }));
          }
        }
      } catch (error) {
        console.warn("Using local profile state:", error.message);
      }
    };
    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [user, profileKey, familyKey, contactsKey, notifKey]);

  useEffect(() => {
    if (user) localStorage.setItem(profileKey, JSON.stringify(profile));
  }, [profile, profileKey, user]);

  useEffect(() => {
    if (user) localStorage.setItem(familyKey, JSON.stringify(family));
  }, [family, familyKey, user]);

  useEffect(() => {
    if (user) localStorage.setItem(contactsKey, JSON.stringify(contacts));
  }, [contacts, contactsKey, user]);

  useEffect(() => {
    if (user) localStorage.setItem(notifKey, JSON.stringify(notifications));
  }, [notifications, notifKey, user]);

  const syncProfileField = async (patch) => {
    try {
      await api.put("/profile", patch);
    } catch (error) {
      console.warn("Updated profile locally:", error.message);
    }
  };

  const updateProfileData = async (newProfileData) => {
    setProfileState(newProfileData);
    await syncProfileField(newProfileData);
  };

  const setFamily = async (nextFamily) => {
    setFamilyState(nextFamily);
    await syncProfileField({ family: nextFamily });
  };

  const setContacts = async (nextContacts) => {
    setContactsState(nextContacts);
    await syncProfileField({ contacts: nextContacts });
  };

  const setNotifications = async (nextNotifs) => {
    setNotificationsState(nextNotifs);
    await syncProfileField({ notifications: nextNotifs });
  };

  return (
    <ProfileContext.Provider
      value={{
        profile,
        setProfile: updateProfileData,
        family,
        setFamily,
        contacts,
        setContacts,
        notifications,
        setNotifications,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useProfile = () => useContext(ProfileContext);
