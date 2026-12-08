import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class HeroBannerItemDto {
  @ApiProperty({ description: 'Unique identifier for the banner slide', example: 'slide-1' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiPropertyOptional({ description: 'Optional accessible alt text / admin label', example: 'Eid Mega Tech Sale' })
  @IsString()
  @IsOptional()
  altText?: string;

  @ApiPropertyOptional({ description: 'Legacy optional title (kept for backward compatibility)', example: 'MacBook Pro 16 M3 Max' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ description: 'Legacy optional subtitle', example: '' })
  @IsString()
  @IsOptional()
  subtitle?: string;

  @ApiProperty({ description: 'Desktop hero banner image/GIF URL (16:9, recommended 1200x675)', example: '/uploads/banners/hero-desktop.webp' })
  @IsString()
  @IsNotEmpty()
  imageUrl!: string;

  @ApiPropertyOptional({ description: 'Optional tablet-optimized hero banner image/GIF URL (16:7, recommended 1024x450)', example: '/uploads/banners/hero-tablet.webp' })
  @IsString()
  @IsOptional()
  tabletImageUrl?: string;

  @ApiPropertyOptional({ description: 'Optional mobile-optimized hero banner image/GIF URL (16:9, recommended 800x450)', example: '/uploads/banners/hero-mobile.webp' })
  @IsString()
  @IsOptional()
  mobileImageUrl?: string;

  @ApiPropertyOptional({ description: 'Legacy optional CTA text' })
  @IsString()
  @IsOptional()
  ctaText?: string;

  @ApiPropertyOptional({ description: 'Optional target URL when banner is clicked', example: '/flash-sale' })
  @IsString()
  @IsOptional()
  linkUrl?: string;

  @ApiPropertyOptional({ description: 'Legacy optional badge text' })
  @IsString()
  @IsOptional()
  badgeText?: string;

  @ApiProperty({ description: 'Display order priority', default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder: number = 0;

  @ApiProperty({ description: 'Whether the banner slide is active', default: true })
  @IsBoolean()
  isActive: boolean = true;
}

export class HeroSideBannerItemDto {
  @ApiProperty({ description: 'Unique identifier for the side banner slot', example: 'side-1' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ description: 'Side banner image/GIF URL (16:9, recommended 600x340)', example: '/uploads/banners/side-1.webp' })
  @IsString()
  @IsNotEmpty()
  imageUrl!: string;

  @ApiPropertyOptional({ description: 'Optional accessible alt text / admin label', example: 'Flash Deals Up to 60% Off' })
  @IsString()
  @IsOptional()
  altText?: string;

  @ApiPropertyOptional({ description: 'Optional target URL when side banner is clicked', example: '/flash-sale' })
  @IsString()
  @IsOptional()
  linkUrl?: string;

  @ApiProperty({ description: 'Display order priority', default: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder: number = 0;

  @ApiProperty({ description: 'Whether the side banner is active', default: true })
  @IsBoolean()
  isActive: boolean = true;
}

export class HeroBannersSettingDto {
  @ApiProperty({ type: [HeroBannerItemDto] })
  banners!: HeroBannerItemDto[];
}
