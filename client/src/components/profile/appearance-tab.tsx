"use client";

import { useTheme } from "next-themes";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Moon, Sun, Monitor } from "lucide-react";
import { useEffect, useState } from "react";

export const AppearanceTab = () => {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <Card className="border-zinc-200 bg-zinc-100/70 shadow-none dark:border-white/10 dark:bg-[#232428]">
            <CardHeader>
                <CardTitle>Chủ đề ứng dụng</CardTitle>
                <CardDescription>Chọn cách Nexus hiển thị trên thiết bị của bạn.</CardDescription>
            </CardHeader>
            <CardContent>
                <RadioGroup
                    defaultValue={theme}
                    onValueChange={(val) => setTheme(val)}
                    className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-3"
                >
                    {/* Light Mode */}
                    <div>
                        <RadioGroupItem value="light" id="light" className="peer sr-only" />
                        <Label
                            htmlFor="light"
                            className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white p-4 text-sm font-semibold transition hover:bg-zinc-200/70 peer-data-[state=checked]:border-indigo-500 peer-data-[state=checked]:bg-indigo-500/10 dark:border-white/10 dark:bg-[#111214] dark:hover:bg-white/[0.06]"
                        >
                            <Sun className="mb-3 h-6 w-6" />
                            Sáng
                        </Label>
                    </div>

                    {/* Dark Mode */}
                    <div>
                        <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
                        <Label
                            htmlFor="dark"
                            className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white p-4 text-sm font-semibold transition hover:bg-zinc-200/70 peer-data-[state=checked]:border-indigo-500 peer-data-[state=checked]:bg-indigo-500/10 dark:border-white/10 dark:bg-[#111214] dark:hover:bg-white/[0.06]"
                        >
                            <Moon className="mb-3 h-6 w-6" />
                            Tối
                        </Label>
                    </div>

                    {/* System Mode */}
                    <div>
                        <RadioGroupItem value="system" id="system" className="peer sr-only" />
                        <Label
                            htmlFor="system"
                            className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-zinc-200 bg-white p-4 text-sm font-semibold transition hover:bg-zinc-200/70 peer-data-[state=checked]:border-indigo-500 peer-data-[state=checked]:bg-indigo-500/10 dark:border-white/10 dark:bg-[#111214] dark:hover:bg-white/[0.06]"
                        >
                            <Monitor className="mb-3 h-6 w-6" />
                            Hệ thống
                        </Label>
                    </div>
                </RadioGroup>
            </CardContent>
        </Card>
    );
};
