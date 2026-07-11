import { useEffect, useState } from "react";
import {
  Box, VStack, HStack, Text, Icon,
  Flex, Image, useColorModeValue,
} from "@chakra-ui/react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation }       from "react-i18next";
import {
  FiGrid, FiFileText, FiUsers, FiList,
  FiSettings, FiSearch, FiGitMerge, FiBell,
} from "react-icons/fi";
import type { IconType }        from "react-icons";
import { notificationService }  from "../services/notification.service";
import type { AppNotification } from "../types/notifications";

interface NavItem {
  to:       string;
  labelKey: string;
  icon:     IconType;
  isNew?:   boolean;
  isNotif?: boolean;
}

const staticItems: NavItem[] = [
  { to: "/",              labelKey: "nav.dashboard",     icon: FiGrid },
  { to: "/documents",     labelKey: "nav.documents",     icon: FiFileText },
  { to: "/smart-search",  labelKey: "nav.smartSearch",   icon: FiSearch,   isNew: true },
  { to: "/workflows",     labelKey: "nav.workflows",     icon: FiGitMerge },
  { to: "/users",         labelKey: "nav.users",         icon: FiUsers },
  { to: "/logs",          labelKey: "nav.logs",          icon: FiList },
  { to: "/notifications", labelKey: "nav.notifications", icon: FiBell,     isNotif: true },
  { to: "/settings",      labelKey: "nav.settings",      icon: FiSettings },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t }    = useTranslation();
  const location = useLocation();
  const [unread, setUnread] = useState(0);

  const bg          = useColorModeValue("white",         "gray.800");
  const border      = useColorModeValue("gray.200",      "gray.700");
  const activeBg    = useColorModeValue("brand.50",      "whiteAlpha.100");
  const activeColor = useColorModeValue("brand.600",     "brand.200");
  const hoverBg     = useColorModeValue("gray.100",      "whiteAlpha.50");

  const syncBadge = (notifications: AppNotification[]) => {
    const unread = notifications.filter(n => !n.is_read).length;
    window.dispatchEvent(new CustomEvent("notif:unread", { detail: unread }));
  };
  useEffect(() => {
    // ── 1. Fetch initial unread count once on mount ───────────────────────
    notificationService
      .getUnreadCount()
      .then(({ unread_count }) => setUnread(unread_count))
      .catch(() => {});

    // ── 2. Listen for live updates dispatched by NotificationBell's SSE ──
    //   NotificationBell fires window.dispatchEvent(new CustomEvent("notif:unread",
    //   { detail: count })) whenever the count changes.
    const handler = (e: Event) => {
      const count = (e as CustomEvent<number>).detail;
      setUnread(count);
    };
    window.addEventListener("notif:unread", handler);
    return () => window.removeEventListener("notif:unread", handler);
  }, []);

  return (
    <Box
      as="aside"
      w={{ base: "full", md: "260px" }}
      h="full"
      bg={bg}
      borderInlineEndWidth={{ base: 0, md: "1px" }}
      borderColor={border}
      py={6}
      px={4}
    >
      {/* Logo */}
      <Flex align="center" gap={3} px={2} mb={8}>
        <Image src="/idms-icon.svg" alt="IDMS" boxSize="40px" draggable={false} />
        <Box>
          <Text
            fontSize="lg"
            fontWeight="extrabold"
            lineHeight="1"
            letterSpacing="-0.5px"
            color={useColorModeValue("#004097", "brand.200")}
          >
            idms
          </Text>
          <Text fontSize="xs" color="gray.500" lineHeight="1.3" mt={1} noOfLines={2}>
            {t("common.appFullName")}
          </Text>
        </Box>
      </Flex>

      {/* Nav items */}
      <VStack as="nav" align="stretch" spacing={1}>
        {staticItems.map((item) => {
          const active =
            item.to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.to);

          return (
            <HStack
              key={item.to}
              as={NavLink}
              to={item.to}
              onClick={onNavigate}
              px={3}
              py={2.5}
              borderRadius="md"
              bg={active ? activeBg : "transparent"}
              color={active ? activeColor : "inherit"}
              fontWeight={active ? "semibold" : "medium"}
              _hover={{ bg: active ? activeBg : hoverBg, textDecoration: "none" }}
              spacing={3}
            >
              <Icon as={item.icon} boxSize={5} />
              <Text>{t(item.labelKey)}</Text>

              {/* "New" chip — Smart Search */}
              {item.isNew && (
                <Text
                  ml="auto"
                  fontSize="9px"
                  fontWeight="700"
                  px={2}
                  py={0.5}
                  borderRadius="full"
                  letterSpacing="0.08em"
                  textTransform="uppercase"
                  bgGradient="linear(to-r, blue.400, purple.500)"
                  color="white"
                  boxShadow="0 0 8px rgba(139, 92, 246, 0.45)"
                >
                  {t("common.new", "New")}
                </Text>
              )}

              {/* Unread count badge — Notifications */}
              {item.isNotif && unread > 0 && (
                <Text
                  ml="auto"
                  fontSize="10px"
                  fontWeight="700"
                  px={1.5}
                  py={0.5}
                  borderRadius="full"
                  minW="18px"
                  textAlign="center"
                  bg="red.500"
                  color="white"
                >
                  {unread > 99 ? "99+" : unread}
                </Text>
              )}
            </HStack>
          );
        })}
      </VStack>
    </Box>
  );
}