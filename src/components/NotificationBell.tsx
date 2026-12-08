// src/components/NotificationBell.tsx
import { useEffect, useRef, useState } from "react";
import { Box, IconButton, useColorModeValue } from "@chakra-ui/react";
import { FiBell } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { notificationService } from "../services/notification.service";

export function NotificationBell() {
  const navigate    = useNavigate();
  const [unread, setUnread] = useState(0);
  const cleanupRef  = useRef<(() => void) | null>(null);

  const badgeBg     = useColorModeValue("red.500",  "red.400");
  const buttonHover = useColorModeValue("gray.100", "whiteAlpha.100");

  const updateCount = (count: number) => {
    setUnread(count);
    window.dispatchEvent(new CustomEvent("notif:unread", { detail: count }));
  };

  useEffect(() => {
    // Read token directly from localStorage — same place authService stores it
    const token = localStorage.getItem("idms.token");
    if (!token) return;

    const cleanup = notificationService.connectSSE(token, {
      onCountChange:  updateCount,
      onNotification: () => {},
      onError:        () => {},
    });

    cleanupRef.current = cleanup;
    return () => cleanup();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Box position="relative" display="inline-flex">
      <IconButton
        aria-label="Notifications"
        icon={<FiBell size={18} />}
        variant="ghost"
        borderRadius="md"
        _hover={{ bg: buttonHover }}
        onClick={() => navigate("/notifications")}
      />
      {unread > 0 && (
        <Box
          position="absolute"
          top="4px"
          right="4px"
          minW="16px"
          h="16px"
          px="3px"
          bg={badgeBg}
          color="white"
          fontSize="9px"
          fontWeight="700"
          lineHeight="16px"
          textAlign="center"
          borderRadius="full"
          pointerEvents="none"
        >
          {unread > 99 ? "99+" : unread}
        </Box>
      )}
    </Box>
  );
}