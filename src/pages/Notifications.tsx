// src/pages/Notifications.tsx
import { useCallback, useEffect, useState } from "react";
import {
  Box, Button, Container, Flex, Heading, HStack,
  Icon, Spinner, Text, VStack, Badge,
  useColorModeValue, useToast, IconButton, Tabs,
  TabList, Tab,
} from "@chakra-ui/react";
import { DeleteIcon } from "@chakra-ui/icons";
import {
  FiCheckCircle, FiBell, FiAlertTriangle,
  FiClock, FiXCircle, FiGitMerge,
} from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { notificationsService } from "../services/workflow.service";
import { extractErrorMessage } from "../services/api.services";
import type { WorkflowNotification, NotificationType } from "../types/workflow";

// ── Notification icon map ─────────────────────────────────────────────────────
const iconMap: Record<NotificationType, { icon: any; scheme: string }> = {
  approval_request:    { icon: FiGitMerge,     scheme: "orange" },
  workflow_completed:  { icon: FiCheckCircle,  scheme: "green"  },
  workflow_rejected:   { icon: FiXCircle,      scheme: "red"    },
  workflow_cancelled:  { icon: FiXCircle,      scheme: "gray"   },
  step_approved:       { icon: FiCheckCircle,  scheme: "green"  },
  step_rejected:       { icon: FiXCircle,      scheme: "red"    },
  deadline_approaching:{ icon: FiClock,        scheme: "orange" },
  deadline_overdue:    { icon: FiAlertTriangle,scheme: "red"    },
};

const urgentTypes: NotificationType[] = [
  "approval_request", "deadline_approaching", "deadline_overdue",
  "workflow_rejected", "step_rejected",
];

// ── Time ago helper ───────────────────────────────────────────────────────────
function timeAgo(dateStr: string, t: (k: string, o?: any) => string): string {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60)   return t("notifications.timeAgo.justNow");
  if (diff < 3600) return t("notifications.timeAgo.minutesAgo", { count: Math.floor(diff / 60) });
  if (diff < 86400)return t("notifications.timeAgo.hoursAgo",   { count: Math.floor(diff / 3600) });
  return t("notifications.timeAgo.daysAgo", { count: Math.floor(diff / 86400) });
}

// ── Notification row ──────────────────────────────────────────────────────────
function NotifRow({ notif, onRead, onDelete, onNavigate }: {
  notif: WorkflowNotification;
  onRead:     (id: string) => void;
  onDelete:   (id: string) => void;
  onNavigate: (notif: WorkflowNotification) => void;
}) {
  const { t }     = useTranslation();
  const bg        = useColorModeValue("white", "gray.800");
  const unreadBg  = useColorModeValue("brand.50", "whiteAlpha.100");
  const border    = useColorModeValue("gray.100", "gray.700");
  const mutedColor = useColorModeValue("gray.500", "gray.400");
  const { icon, scheme } = iconMap[notif.notification_type] ?? { icon: FiBell, scheme: "gray" };

  return (
    <Flex
      bg={notif.is_read ? bg : unreadBg}
      border="1px solid" borderColor={border}
      borderRadius="xl" p={3} gap={3} align="flex-start"
      cursor="pointer" _hover={{ borderColor: "brand.300" }}
      transition="all 0.15s"
      onClick={() => { if (!notif.is_read) onRead(notif.id); onNavigate(notif); }}
      position="relative"
    >
      {/* Unread dot */}
      {!notif.is_read && (
        <Box
          position="absolute" top="14px" left="-4px"
          w="8px" h="8px" borderRadius="full"
          bg={`${scheme}.400`}
        />
      )}

      {/* Icon */}
      <Flex
        w="34px" h="34px" borderRadius="lg" flexShrink={0}
        bg={`${scheme}.100`} align="center" justify="center"
      >
        <Icon as={icon} color={`${scheme}.500`} boxSize={4} />
      </Flex>

      {/* Content */}
      <Box flex={1} minW={0}>
        <Text
          fontSize="sm" fontWeight={notif.is_read ? "normal" : "semibold"}
          noOfLines={1} mb={0.5}
        >
          {notif.title}
        </Text>
        <Text fontSize="xs" color={mutedColor} noOfLines={2} mb={1}>
          {notif.message}
        </Text>
        <Text fontSize="10px" color={mutedColor}>
          {timeAgo(notif.created_at, t)}
        </Text>
      </Box>

      {/* Delete */}
      <IconButton
        aria-label="Delete"
        icon={<DeleteIcon />}
        size="xs" variant="ghost"
        colorScheme="gray" flexShrink={0}
        onClick={e => { e.stopPropagation(); onDelete(notif.id); }}
      />
    </Flex>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function NotificationsPage() {
  const { t }    = useTranslation();
  const navigate = useNavigate();
  const toast    = useToast();
  const bg       = useColorModeValue("gray.50", "gray.900");

  const [all,     setAll]     = useState<WorkflowNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabIdx,  setTabIdx]  = useState(0);
  const [marking, setMarking] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsService.list({ limit: 100 });
      setAll(res.notifications);
    } catch (err) {
      toast({
        title: extractErrorMessage(err, t("errors.serverError")),
        status: "error", duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  }, [t, toast]);

  useEffect(() => { void fetchAll(); }, [fetchAll]);

  // Filter by tab
  const filtered = all.filter(n => {
    if (tabIdx === 1) return !n.is_read;
    if (tabIdx === 2) return urgentTypes.includes(n.notification_type);
    return true;
  });

  const unreadCount = all.filter(n => !n.is_read).length;

  const handleRead = async (id: string) => {
    setAll(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    try { await notificationsService.markRead(id); } catch {}
  };

  const handleDelete = async (id: string) => {
    setAll(prev => prev.filter(n => n.id !== id));
    try { await notificationsService.delete(id); } catch {}
  };

  const handleMarkAll = async () => {
    setMarking(true);
    try {
      await notificationsService.markAllRead();
      setAll(prev => prev.map(n => ({ ...n, is_read: true })));
      toast({ title: t("notifications.allRead"), status: "success", duration: 2000 });
    } catch (err) {
      toast({ title: extractErrorMessage(err, t("errors.serverError")), status: "error" });
    } finally {
      setMarking(false);
    }
  };

  const handleNavigate = (notif: WorkflowNotification) => {
    if (notif.related_workflow_id)
      navigate(`/workflows/${notif.related_workflow_id}`);
  };

  return (
    <Box minH="100vh" bg={bg}>
      <Container maxW="700px" px={{ base: 3, sm: 4, md: 6 }} py={{ base: 4, md: 6 }}>

        {/* Header */}
        <Flex align="center" justify="space-between" mb={5}>
          <HStack>
            <Heading size="md">{t("notifications.title")}</Heading>
            {unreadCount > 0 && (
              <Badge colorScheme="red" borderRadius="full" fontSize="xs">
                {unreadCount}
              </Badge>
            )}
          </HStack>
          {unreadCount > 0 && (
            <Button
              size="sm" variant="ghost" isLoading={marking}
              onClick={handleMarkAll}
            >
              {t("notifications.markAllRead")}
            </Button>
          )}
        </Flex>

        {/* Tabs */}
        <Tabs
          index={tabIdx} onChange={setTabIdx}
          variant="soft-rounded" colorScheme="brand"
          size="sm" mb={4}
        >
          <TabList gap={1}>
            <Tab>{t("notifications.tabs.all")} ({all.length})</Tab>
            <Tab>{t("notifications.tabs.unread")} ({unreadCount})</Tab>
            <Tab>{t("notifications.tabs.urgent")}</Tab>
          </TabList>
        </Tabs>

        {/* Content */}
        {loading ? (
          <Flex justify="center" align="center" py={20} gap={3}>
            <Spinner color="brand.400" />
            <Text color="gray.500">{t("common.loading")}</Text>
          </Flex>
        ) : filtered.length === 0 ? (
          <VStack py={20} spacing={3}>
            <Icon as={FiBell} boxSize={10} color="gray.300" />
            <Text fontWeight="semibold" color="gray.500">
              {t("notifications.noNotifications")}
            </Text>
            <Text fontSize="sm" color="gray.400">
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
      </Container>
    </Box>
  );
}