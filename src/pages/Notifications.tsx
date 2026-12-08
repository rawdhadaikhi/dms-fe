import { useCallback, useEffect, useState } from "react";
import {
  Box, Flex, Heading, HStack, Icon, Spinner,
  Text, VStack, Badge, useColorModeValue,
  useToast, IconButton, Tabs, TabList, Tab, Button,
} from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import {
  FiUploadCloud, FiRefreshCw, FiEdit3, FiRotateCcw,
  FiToggleRight, FiClock, FiAlertTriangle,
  FiArchive, FiBell,
} from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { notificationService } from "../services/notification.service";
import type { AppNotification, NotifType } from "../types/notifications";
import type { TFunction } from "i18next";

// ── Type config ───────────────────────────────────────────────────────────────

const typeConfig: Record<NotifType, { icon: any; scheme: string }> = {
  document_uploaded: { icon: FiUploadCloud,   scheme: "blue"   },
  version_uploaded:  { icon: FiRefreshCw,     scheme: "purple" },
  version_restored:  { icon: FiRotateCcw,     scheme: "teal"   },
  version_renamed:   { icon: FiEdit3,         scheme: "gray"   },
  document_updated:  { icon: FiEdit3,         scheme: "gray"   },
  status_changed:    { icon: FiToggleRight,   scheme: "teal"   },
  deadline_reminder: { icon: FiClock,         scheme: "orange" },
  document_expired:  { icon: FiAlertTriangle, scheme: "red"    },
  document_archived: { icon: FiArchive,       scheme: "purple" },
};

const urgentTypes: NotifType[] = ["deadline_reminder", "document_expired"];

function timeAgo(dateStr: string, t: TFunction): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60)    return t("notifications.timeAgo.justNow");
  if (diff < 3600)  return t("notifications.timeAgo.minutes", { count: Math.floor(diff / 60) });
  if (diff < 86400) return t("notifications.timeAgo.hours",   { count: Math.floor(diff / 3600) });
  return t("notifications.timeAgo.days", { count: Math.floor(diff / 86400) });
}

// ── Notification row ──────────────────────────────────────────────────────────

function NotifRow({ notif, onRead, onDelete, onNavigate }: {
  notif:      AppNotification;
  onRead:     (id: string) => void;
  onDelete:   (id: string) => void;
  onNavigate: (notif: AppNotification) => void;
}) {
  const { t }       = useTranslation();
  const bg          = useColorModeValue("white", "gray.800");
  const unreadBg    = useColorModeValue("brand.50", "whiteAlpha.100");
  const border      = useColorModeValue("gray.100", "gray.700");
  const hoverBorder = useColorModeValue("brand.200", "brand.500");
  const mutedColor  = useColorModeValue("gray.500", "gray.400");
  const cfg = typeConfig[notif.notif_type] ?? { icon: FiBell, scheme: "gray" };
  const typeLabel = t(`notifications.types.${notif.notif_type}`, t("notifications.types.default"));

  return (
    <Flex
      bg={notif.is_read ? bg : unreadBg}
      border="1px solid"
      borderColor={border}
      borderRadius="xl"
      p={4}
      gap={4}
      align="flex-start"
      position="relative"
      cursor="pointer"
      _hover={{ borderColor: hoverBorder, shadow: "sm" }}
      transition="all 0.15s"
      onClick={() => { if (!notif.is_read) onRead(notif.id); onNavigate(notif); }}
    >
      {!notif.is_read && (
        <Box
          position="absolute" top="18px" left="-5px"
          w="9px" h="9px" borderRadius="full"
          bg={`${cfg.scheme}.400`}
          boxShadow={`0 0 6px var(--chakra-colors-${cfg.scheme}-300)`}
        />
      )}

      <Flex
        w="40px" h="40px" borderRadius="lg" flexShrink={0}
        bg={`${cfg.scheme}.100`} align="center" justify="center"
      >
        <Icon as={cfg.icon} color={`${cfg.scheme}.500`} boxSize={5} />
      </Flex>

      <Box flex={1} minW={0}>
        <Flex align="center" gap={2} mb={0.5} flexWrap="wrap">
          <Text
            fontSize="sm"
            fontWeight={notif.is_read ? "medium" : "semibold"}
            noOfLines={1}
          >
            {notif.title}
          </Text>
          <Badge
            colorScheme={cfg.scheme}
            fontSize="9px" px={2} py={0.5}
            borderRadius="full"
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {typeLabel}
          </Badge>
        </Flex>
        <Text fontSize="sm" color={mutedColor} noOfLines={2} mb={1.5}>
          {notif.message}
        </Text>
        <Text fontSize="11px" color={mutedColor} fontWeight="medium">
          {timeAgo(notif.created_at, t)}
        </Text>
      </Box>

      <HStack spacing={1} flexShrink={0}>
        {!notif.is_read && (
          <IconButton
            aria-label={t("notifications.markReadAria")}
            icon={<Box w="8px" h="8px" borderRadius="full" bg={`${cfg.scheme}.400`} />}
            size="xs" variant="ghost"
            onClick={e => { e.stopPropagation(); onRead(notif.id); }}
          />
        )}
        <IconButton
          aria-label={t("notifications.deleteAria")}
          icon={<DeleteIcon />}
          size="xs" variant="ghost" colorScheme="gray"
          onClick={e => { e.stopPropagation(); onDelete(notif.id); }}
        />
      </HStack>
    </Flex>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function NotificationsPage() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const toast    = useToast();

  const bg          = useColorModeValue("gray.50",  "gray.900");
  const headerBg    = useColorModeValue("white",    "gray.800");
  const borderColor = useColorModeValue("gray.200", "gray.700");
  const emptyIconBg = useColorModeValue("gray.100", "gray.700");

  const [all,     setAll]     = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabIdx,  setTabIdx]  = useState(0);
  const [marking, setMarking] = useState(false);

  const syncBadge = (notifications: AppNotification[]) => {
    const unread = notifications.filter(n => !n.is_read).length;
    window.dispatchEvent(new CustomEvent("notif:unread", { detail: unread }));
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res           = await notificationService.list({ limit: 100 });
      const notifications = res.notifications ?? [];
      setAll(notifications);
      syncBadge(notifications);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status && status >= 500) {
        toast({ title: t("notifications.loadError"), status: "error", duration: 3000 });
      }
      setAll([]);
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const handleNew = (e: Event) => {
      const notif = (e as CustomEvent<AppNotification>).detail;
      setAll(prev => {
        if (prev.some(n => n.id === notif.id)) return prev;
        const updated = [notif, ...prev];
        syncBadge(updated);
        return updated;
      });
    };

    window.addEventListener("notif:new", handleNew);
    return () => window.removeEventListener("notif:new", handleNew);
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  const unreadCount = all.filter(n => !n.is_read).length;

  const filtered = all.filter(n => {
    if (tabIdx === 1) return !n.is_read;
    if (tabIdx === 2) return urgentTypes.includes(n.notif_type);
    return true;
  });

  const handleRead = async (id: string) => {
    const updated = all.map(n => n.id === id ? { ...n, is_read: true } : n);
    setAll(updated); syncBadge(updated);
    try { await notificationService.markRead(id); } catch { /* ignore */ }
  };

  const handleDelete = async (id: string) => {
    const updated = all.filter(n => n.id !== id);
    setAll(updated); syncBadge(updated);
    try { await notificationService.delete(id); } catch { /* ignore */ }
  };

  const handleMarkAll = async () => {
    setMarking(true);
    try {
      await notificationService.markAllRead();
      const updated = all.map(n => ({ ...n, is_read: true }));
      setAll(updated); syncBadge(updated);
      toast({ title: t("notifications.allRead"), status: "success", duration: 2000 });
    } catch {
      toast({ title: t("notifications.markAllError"), status: "error" });
    } finally { setMarking(false); }
  };

  const handleNavigate = (notif: AppNotification) => {
    if (!notif.document_id) return;
    switch (notif.notif_type) {
      case "version_uploaded":
      case "version_restored":
      case "version_renamed":
        navigate(`/documents/${notif.document_id}/history`);
        break;
      case "status_changed":
      case "deadline_reminder":
      case "document_expired":
      case "document_archived":
        navigate("/workflows");
        break;
      case "document_uploaded":
      case "document_updated":
      default:
        navigate(`/documents/${notif.document_id}`);
        break;
    }
  };

  return (
    <Box minH="100%" bg={bg}>

      <Box
        bg={headerBg} borderBottomWidth="1px" borderColor={borderColor}
        px={{ base: 4, md: 8 }} py={4}
        position="sticky" top={0} zIndex={2}
      >
        <Flex align="center" justify="space-between" mb={3}>
          <HStack spacing={3}>
            <Heading size="md" fontWeight="semibold">
              {t("notifications.title")}
            </Heading>
            {unreadCount > 0 && (
              <Badge colorScheme="red" borderRadius="full" px={2} fontSize="xs">
                {t("notifications.unreadBadge", { count: unreadCount })}
              </Badge>
            )}
          </HStack>
          {unreadCount > 0 && (
            <Button size="sm" variant="ghost" colorScheme="brand"
              isLoading={marking} onClick={handleMarkAll}>
              {t("notifications.markAllRead")}
            </Button>
          )}
        </Flex>

        <Tabs index={tabIdx} onChange={setTabIdx}
          variant="soft-rounded" colorScheme="brand" size="sm">
          <TabList gap={1}>
            <Tab>{t("notifications.tabs.allWithCount", { count: all.length })}</Tab>
            <Tab>
              {t("notifications.tabs.unread")}
              {unreadCount > 0 && (
                <Badge ml={1.5} colorScheme="red" borderRadius="full" fontSize="9px">
                  {unreadCount}
                </Badge>
              )}
            </Tab>
            <Tab>{t("notifications.tabs.urgent")}</Tab>
          </TabList>
        </Tabs>
      </Box>

      <Box px={{ base: 4, md: 8 }} py={6}>
        {loading ? (
          <Flex justify="center" align="center" py={20} gap={3}>
            <Spinner color="brand.400" size="md" />
            <Text color="gray.500">{t("common.loading")}</Text>
          </Flex>
        ) : filtered.length === 0 ? (
          <VStack py={24} spacing={3}>
            <Flex
              w="64px" h="64px" borderRadius="2xl"
              bg={emptyIconBg}
              align="center" justify="center"
            >
              <Icon as={FiBell} boxSize={7} color="gray.400" />
            </Flex>
            <Text fontWeight="semibold" color="gray.500" fontSize="md">
              {t("notifications.noNotifications")}
            </Text>
            <Text fontSize="sm" color="gray.400" textAlign="center" maxW="300px">
              {t("notifications.noNotificationsDesc")}
            </Text>
          </VStack>
        ) : (
          <VStack spacing={2} align="stretch">
            {filtered.map(n => (
              <NotifRow
                key={n.id} notif={n}
                onRead={handleRead}
                onDelete={handleDelete}
                onNavigate={handleNavigate}
              />
            ))}
          </VStack>
        )}
      </Box>
    </Box>
  );
}