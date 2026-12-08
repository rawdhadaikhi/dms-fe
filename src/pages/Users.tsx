import { useEffect, useState } from "react";
import {
  Box,
  Heading,
  HStack,
  Stack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Text,
  Badge,
  Avatar,
  Spinner,
  useColorModeValue,
  Flex,
  Button,
  Input,
  InputGroup,
  InputLeftElement,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Select,
  Switch,
  NumberInput,
  NumberInputField,
  useDisclosure,
  useToast,
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Progress,
  Tooltip,
  Icon,
} from "@chakra-ui/react";
import { SearchIcon, EditIcon, DeleteIcon } from "@chakra-ui/icons";
import { FiLock } from "react-icons/fi";
import { useTranslation } from "react-i18next";
import { useRef } from "react";
import { usersService } from "../services/users.services.ts";
import type { User, AdminUserCreatePayload, AdminUserUpdatePayload } from "../types/api";
import { extractErrorMessage } from "../services/api.services.ts";
import { MultiSelectFilter, type FilterOption } from "../components/MultiSelectFilter";
import { useAuth } from "../context/AuthContext";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Create / Edit user modal ─────────────────────────────────────────────────

interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null; // null = create mode
  onSaved: () => void;
}

function UserFormModal({ isOpen, onClose, user, onSaved }: UserFormModalProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEdit = Boolean(user);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<"admin" | "user">("user");
  const [isActive, setIsActive] = useState(true);
  const [quotaMb, setQuotaMb] = useState(100);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setEmail(user.email);
      setUsername(user.username ?? "");
      setRole(user.role);
      setIsActive(user.is_active);
      setQuotaMb(Math.round(user.storage_quota_bytes / (1024 * 1024)));
      setPassword("");
    } else {
      setEmail("");
      setUsername("");
      setRole("user");
      setIsActive(true);
      setQuotaMb(100);
      setPassword("");
    }
  }, [user, isOpen]);

  const handleSave = async () => {
    setSaving(true);
    try {
      if (isEdit && user) {
        const payload: AdminUserUpdatePayload = {
          username: username || undefined,
          role,
          is_active: isActive,
          storage_quota_bytes: quotaMb * 1024 * 1024,
        };
        await usersService.update(user._id, payload);
        toast({ status: "success", title: t("users.updated", "User updated") });
      } else {
        const payload: AdminUserCreatePayload = {
          email,
          password,
          username: username || undefined,
          role,
          storage_quota_bytes: quotaMb * 1024 * 1024,
        };
        await usersService.create(payload);
        toast({ status: "success", title: t("users.created", "User created") });
      }
      onSaved();
      onClose();
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {isEdit ? t("users.editUser", "Edit User") : t("users.createUser", "Create User")}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing={4}>
            <FormControl isRequired isDisabled={isEdit}>
              <FormLabel>{t("users.email")}</FormLabel>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
              />
            </FormControl>

            {!isEdit && (
              <FormControl isRequired>
                <FormLabel>{t("users.password", "Password")}</FormLabel>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  minLength={8}
                />
              </FormControl>
            )}

            <FormControl>
              <FormLabel>{t("users.username", "Username")}</FormLabel>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Optional"
              />
            </FormControl>

            <FormControl>
              <FormLabel>{t("users.role", "Role")}</FormLabel>
              <Select value={role} onChange={(e) => setRole(e.target.value as "admin" | "user")}>
                <option value="user">{t("users.roleUser", "User")}</option>
                <option value="admin">{t("users.roleAdmin", "Admin")}</option>
              </Select>
            </FormControl>

            <FormControl>
              <FormLabel>{t("users.quota", "Storage Quota (MB)")}</FormLabel>
              <NumberInput
                value={quotaMb}
                onChange={(_, val) => setQuotaMb(Number.isNaN(val) ? 0 : val)}
                min={0}
              >
                <NumberInputField />
              </NumberInput>
            </FormControl>

            {isEdit && (
              <FormControl display="flex" alignItems="center">
                <FormLabel mb="0">{t("users.active", "Active")}</FormLabel>
                <Switch isChecked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              </FormControl>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" mr={3} onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            colorScheme="brand"
            onClick={handleSave}
            isLoading={saving}
            isDisabled={!email || (!isEdit && password.length < 8)}
          >
            {t("common.save", "Save")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

// ── Not authorized view ───────────────────────────────────────────────────────

function NotAuthorized() {
  const { t } = useTranslation();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const iconColor = useColorModeValue("gray.400", "gray.500");

  return (
    <Box bg={cardBg} p={10} borderRadius="xl" borderWidth="1px" borderColor={border}>
      <Flex direction="column" align="center" justify="center" gap={3} py={10}>
        <Icon as={FiLock} boxSize={10} color={iconColor} />
        <Text fontSize="lg" fontWeight="semibold">
          {t("users.notAuthorized", "Not authorized")}
        </Text>
        <Text fontSize="sm" color="gray.500" textAlign="center">
          {t("users.notAuthorizedDesc", "Only administrators can view this page.")}
        </Text>
      </Flex>
    </Box>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { isAdmin, userId: currentUserId } = useAuth();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");

  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fStatus, setFStatus] = useState<FilterOption[]>([]);
  const [fRole, setFRole] = useState<FilterOption[]>([]);
  const [search, setSearch] = useState("");

  const { isOpen: isFormOpen, onOpen: onFormOpen, onClose: onFormClose } = useDisclosure();
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
  const [toDelete, setToDelete] = useState<User | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const statusOptions: FilterOption[] = [
    { value: "active", label: t("filters.active") },
    { value: "inactive", label: t("filters.inactive") },
  ];
  const roleOptions: FilterOption[] = [
    { value: "admin", label: t("users.roleAdmin", "Admin") },
    { value: "user", label: t("users.roleUser", "User") },
  ];

  const load = async () => {
    setLoading(true);
    try {
      const res = await usersService.list(0, 100);
      setUsers(res.users);
      setTotal(res.total);
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // ── NEW: skip fetching entirely for non-admins ─────────────────────────
    if (isAdmin) {
      void load();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString(i18n.language, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const filtered = users.filter((u) => {
    if (search && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    if (fStatus.length > 0) {
      const key = u.is_active ? "active" : "inactive";
      if (!fStatus.some((o) => o.value === key)) return false;
    }
    if (fRole.length > 0 && !fRole.some((o) => o.value === u.role)) return false;
    return true;
  });

  const openEdit = (u: User) => {
    setEditingUser(u);
    onFormOpen();
  };

  const requestDelete = (u: User) => {
    setToDelete(u);
    onDeleteOpen();
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await usersService.remove(toDelete._id);
      toast({ status: "success", title: t("users.deleted", "User deleted") });
      setUsers((prev) => prev.filter((u) => u._id !== toDelete._id));
      setTotal((prev) => prev - 1);
    } catch (err) {
      toast({ status: "error", title: extractErrorMessage(err, t("errors.serverError")) });
    } finally {
      onDeleteClose();
      setToDelete(null);
    }
  };

  // ── NEW: non-admins see only the "not authorized" panel ────────────────────
  if (!isAdmin) {
    return (
      <Stack spacing={6}>
        <Box>
          <Heading size="lg">{t("users.title")}</Heading>
          <Text color="gray.500">{t("users.subtitle")}</Text>
        </Box>
        <NotAuthorized />
      </Stack>
    );
  }

  return (
    <Stack spacing={6}>
      <Box>
        <Heading size="lg">{t("users.title")}</Heading>
        <Text color="gray.500">{t("users.subtitle")}</Text>
      </Box>

      <Box bg={cardBg} p={{ base: 3, md: 5 }} borderRadius="xl" borderWidth="1px" borderColor={border}>
        <Flex wrap="wrap" gap={3} mb={4} align="end">
          <Box minW="220px" flex={{ base: "1 1 100%", md: "0 0 auto" }}>
            <InputGroup size="sm">
              <InputLeftElement pointerEvents="none">
                <SearchIcon color="gray.400" />
              </InputLeftElement>
              <Input
                placeholder={t("common.search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                borderRadius="md"
              />
            </InputGroup>
          </Box>
          <MultiSelectFilter
            label={t("filters.status")}
            options={statusOptions}
            value={fStatus}
            onChange={setFStatus}
          />
          <MultiSelectFilter
            label={t("users.role", "Role")}
            options={roleOptions}
            value={fRole}
            onChange={setFRole}
          />
          {(fStatus.length > 0 || fRole.length > 0 || search) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFStatus([]);
                setFRole([]);
                setSearch("");
              }}
            >
              {t("filters.reset")}
            </Button>
          )}
        </Flex>

        {loading ? (
          <HStack justify="center" py={10}>
            <Spinner />
          </HStack>
        ) : filtered.length === 0 ? (
          <Text color="gray.500" textAlign="center" py={10}>
            {t("common.empty")}
          </Text>
        ) : (
          <>
            <Text fontSize="sm" color="gray.500" mb={3}>
              {t("users.total", { count: total })}
            </Text>
            <TableContainer>
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th>{t("users.email")}</Th>
                    <Th>{t("users.role", "Role")}</Th>
                    <Th>{t("users.status")}</Th>
                    <Th display={{ base: "none", lg: "table-cell" }}>{t("users.storage", "Storage")}</Th>
                    <Th display={{ base: "none", md: "table-cell" }}>{t("users.createdAt")}</Th>
                    <Th>{t("common.actions")}</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filtered.map((u) => {
                    const usedPct = u.storage_quota_bytes > 0
                      ? Math.min(100, (u.storage_used_bytes / u.storage_quota_bytes) * 100)
                      : 0;
                    const isSelf = u._id === currentUserId;
                    return (
                      <Tr key={u._id}>
                        <Td>
                          <HStack>
                            <Avatar size="xs" name={u.username || u.email} />
                            <Box>
                              <Text>{u.email}</Text>
                              {u.username && (
                                <Text fontSize="xs" color="gray.500">{u.username}</Text>
                              )}
                            </Box>
                          </HStack>
                        </Td>
                        <Td>
                          <Badge colorScheme={u.role === "admin" ? "purple" : "gray"}>
                            {u.role === "admin" ? t("users.roleAdmin", "Admin") : t("users.roleUser", "User")}
                          </Badge>
                        </Td>
                        <Td>
                          <Badge colorScheme={u.is_active ? "green" : "red"}>
                            {u.is_active ? t("users.active") : t("users.inactive")}
                          </Badge>
                        </Td>
                        <Td display={{ base: "none", lg: "table-cell" }} minW="140px">
                          <Tooltip
                            label={`${formatBytes(u.storage_used_bytes)} / ${formatBytes(u.storage_quota_bytes)}`}
                          >
                            <Box>
                              <Progress
                                value={usedPct}
                                size="xs"
                                borderRadius="full"
                                colorScheme={usedPct >= 90 ? "red" : usedPct >= 70 ? "orange" : "green"}
                              />
                              <Text fontSize="xs" color="gray.500" mt={1}>
                                {formatBytes(u.storage_used_bytes)} / {formatBytes(u.storage_quota_bytes)}
                              </Text>
                            </Box>
                          </Tooltip>
                        </Td>
                        <Td display={{ base: "none", md: "table-cell" }}>{fmtDate(u.created_at)}</Td>
                        <Td>
                          <HStack spacing={1}>
                            <IconButton
                              aria-label={t("common.edit", "Edit")}
                              size="sm"
                              variant="ghost"
                              icon={<EditIcon />}
                              onClick={() => openEdit(u)}
                            />
                            <Tooltip
                              label={isSelf ? t("users.cannotDeleteSelf", "You cannot delete your own account") : ""}
                            >
                              <IconButton
                                aria-label={t("common.delete", "Delete")}
                                size="sm"
                                variant="ghost"
                                colorScheme="red"
                                icon={<DeleteIcon />}
                                isDisabled={isSelf}
                                onClick={() => requestDelete(u)}
                              />
                            </Tooltip>
                          </HStack>
                        </Td>
                      </Tr>
                    );
                  })}
                </Tbody>
              </Table>
            </TableContainer>
          </>
        )}
      </Box>

      <UserFormModal
        isOpen={isFormOpen}
        onClose={onFormClose}
        user={editingUser}
        onSaved={load}
      />

      <AlertDialog isOpen={isDeleteOpen} leastDestructiveRef={cancelRef} onClose={onDeleteClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader>{t("common.confirm")}</AlertDialogHeader>
            <AlertDialogBody>
              {t("users.deleteConfirm", "Are you sure you want to delete this user?")}
              {toDelete && (
                <Text fontWeight="semibold" mt={2}>{toDelete.email}</Text>
              )}
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onDeleteClose} variant="ghost">
                {t("common.cancel")}
              </Button>
              <Button colorScheme="red" ms={3} onClick={confirmDelete}>
                {t("common.delete")}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Stack>
  );
}