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
} from "@chakra-ui/react";
import { SearchIcon } from "@chakra-ui/icons";
import { useTranslation } from "react-i18next";
import { usersService } from "../services/users.services.ts";
import type { User } from "../types/api";
import { MultiSelectFilter, type FilterOption } from "../components/MultiSelectFilter";

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const cardBg = useColorModeValue("white", "gray.800");
  const border = useColorModeValue("gray.200", "gray.700");
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fStatus, setFStatus] = useState<FilterOption[]>([]);
  const [search, setSearch] = useState("");

  const statusOptions: FilterOption[] = [
    { value: "active", label: t("filters.active") },
    { value: "inactive", label: t("filters.inactive") },
  ];

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await usersService.list(0, 100);
        setUsers(res.users);
        setTotal(res.total);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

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
    return true;
  });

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
          {(fStatus.length > 0 || search) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFStatus([]);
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
                    <Th>{t("users.status")}</Th>
                    <Th display={{ base: "none", md: "table-cell" }}>{t("users.createdAt")}</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {filtered.map((u) => (
                    <Tr key={u._id}>
                      <Td>
                        <HStack>
                          <Avatar size="xs" name={u.email} />
                          <Text>{u.email}</Text>
                        </HStack>
                      </Td>
                      <Td>
                        <Badge colorScheme={u.is_active ? "green" : "red"}>
                          {u.is_active ? t("users.active") : t("users.inactive")}
                        </Badge>
                      </Td>
                      <Td display={{ base: "none", md: "table-cell" }}>{fmtDate(u.created_at)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </TableContainer>
          </>
        )}
      </Box>
    </Stack>
  );
}
