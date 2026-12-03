import type { SVGAttributes } from 'react';
import { SchoolMark } from '@/components/school-mark';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return <SchoolMark {...props} />;
}
